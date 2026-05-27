# Production Deployment Guide

This repository is now prepared for a VPS production rollout using:

- Next.js web app under PM2
- NestJS API under PM2
- Docker-managed PostgreSQL and Redis bound to `127.0.0.1`
- Nginx reverse proxy with SSL termination
- Let’s Encrypt certificates
- Daily backup scripts and ops runbook

## What Still Requires Real External Access

The codebase can now be deployed cleanly, but a real public go-live still depends on infrastructure and credentials that are not present inside this workspace:

- domain registrar / DNS control for `bhavytreders.com`
- SSH access to the target VPS
- live Razorpay and Stripe credentials
- SMTP, WhatsApp, and SMS provider credentials
- S3 or equivalent object storage credentials
- GitHub repository or another delivery channel for the server

## Recommended Topology

- `Nginx` on the VPS:
  - public ports `80` and `443`
  - routes `/` to Next.js on `127.0.0.1:3000`
  - routes `/api/*` to NestJS on `127.0.0.1:4000`
- `PM2` on the VPS:
  - `bhavy-web`
  - `bhavy-api`
- `Docker` on the VPS:
  - PostgreSQL 16
  - Redis 7
- `AWS S3` or equivalent:
  - documents
  - uploads
  - backup offload

## 1. Provision the VPS and DNS

- Minimum target:
  - Ubuntu 24.04 LTS
  - 4 GB RAM
  - 2 vCPU
  - 80 GB SSD
- Create DNS records:
  - `A @ -> <server-public-ip>`
  - `A www -> <server-public-ip>`

## 2. Upload the Project to the Server

If you have GitHub, clone the repository into `/srv/bhavy-traders`.

If GitHub is not ready yet, upload the project as an archive and extract it there. This workspace is not currently a git repository, so a direct push cannot happen from here without first initializing a repo and connecting a remote.

## 3. Bootstrap the Server

Run as `root`:

```bash
APP_USER=bhavy APP_DIR=/srv/bhavy-traders bash deploy/scripts/bootstrap-ubuntu.sh
```

This script installs:

- Node.js LTS
- Nginx
- Docker Engine + Compose plugin
- PM2
- Certbot
- UFW
- Fail2ban
- AWS CLI for optional backup offload

## 4. Create the Production Environment File

Copy the template and replace every placeholder:

```bash
cp /srv/bhavy-traders/.env.production.example /etc/bhavy-traders/bhavy-traders.env
nano /etc/bhavy-traders/bhavy-traders.env
```

The deployment validator will fail if placeholder values such as `replace` or `example.com` remain.

## 5. Start PostgreSQL and Redis

```bash
cd /srv/bhavy-traders
docker compose -f docker-compose.production.yml --env-file /etc/bhavy-traders/bhavy-traders.env up -d
```

Services are intentionally bound to `127.0.0.1` so they are not exposed to the public internet.

## 6. Build and Start the Applications

```bash
APP_DIR=/srv/bhavy-traders \
ENV_FILE=/etc/bhavy-traders/bhavy-traders.env \
bash /srv/bhavy-traders/deploy/scripts/deploy-vps.sh
```

This deployment script:

- validates the environment file
- starts PostgreSQL and Redis if needed
- installs app dependencies
- runs Prisma generate + migrate deploy
- builds web and API bundles
- reloads PM2 using `deploy/pm2/ecosystem.config.cjs`
- verifies local health checks

## 7. Configure Nginx

Install the proxy snippets:

```bash
cp /srv/bhavy-traders/deploy/nginx/bhavy-proxy-headers.conf /etc/nginx/snippets/bhavy-proxy-headers.conf
cp /srv/bhavy-traders/deploy/nginx/admin-allowlist.example.conf /etc/nginx/snippets/bhavy-admin-allowlist.conf
nano /etc/nginx/snippets/bhavy-admin-allowlist.conf
```

Install the site config:

```bash
cp /srv/bhavy-traders/deploy/nginx/bhavytreders.conf /etc/nginx/sites-available/bhavytreders
ln -sf /etc/nginx/sites-available/bhavytreders /etc/nginx/sites-enabled/bhavytreders
nginx -t
systemctl reload nginx
```

## 8. Issue SSL Certificates

After DNS resolves to the VPS:

```bash
certbot --nginx -d bhavytreders.com -d www.bhavytreders.com
systemctl reload nginx
```

## 9. Install Backups

```bash
APP_DIR=/srv/bhavy-traders bash /srv/bhavy-traders/deploy/scripts/install-cron.sh
```

Backup scripts included:

- `deploy/scripts/backup-postgres.sh`
- `deploy/scripts/backup-uploads.sh`
- `deploy/scripts/restore-postgres.sh`

## 10. Payment Go-Live Requirements

Before enabling checkout publicly:

- switch Razorpay to live keys
- switch Stripe to live keys
- register live webhook endpoints
- verify:
  - successful payment
  - failed payment
  - duplicate payment prevention
  - refund flow
  - invoice generation after payment
  - GST amount accuracy

## 11. Monitoring and Security

- Disable Swagger in production unless needed:
  - `ENABLE_SWAGGER=false`
- Restrict admin by both:
  - `ADMIN_IP_ALLOWLIST` in the API env
  - `/etc/nginx/snippets/bhavy-admin-allowlist.conf` in Nginx
- Review [operations-runbook.md](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/docs/operations-runbook.md)

## 12. Final Go-Live Checklist

- `https://www.bhavytreders.com` loads with a valid certificate
- `https://www.bhavytreders.com/api/v1/public/health` returns `200`
- PM2 survives reboot:
  - `pm2 save`
  - `pm2 startup`
- admin routes are IP-restricted
- payment webhooks are verified
- SMTP and WhatsApp alerts are working
- backup jobs have run successfully
- restore drill has been tested
- Lighthouse, SEO, and mobile smoke tests are clean
