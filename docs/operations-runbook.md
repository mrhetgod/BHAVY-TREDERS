# Operations Runbook

## Monitoring Stack

- Use PM2 for process supervision:
  - `pm2 status`
  - `pm2 logs bhavy-web`
  - `pm2 logs bhavy-api`
- Send application exceptions to Sentry using `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN`.
- Monitor uptime externally for:
  - `https://www.bhavytreders.com`
  - `https://www.bhavytreders.com/api/v1/public/health`
- Track server health with provider monitoring or an agent such as Datadog, Grafana Agent, or Netdata.

## Alert Thresholds

- CPU sustained above 75% for 10 minutes
- RAM above 80%
- Disk above 75%
- SSL expiry within 15 days
- API health check failing for 2 consecutive minutes
- Payment webhook delivery failures
- SMTP or WhatsApp notification failures
- PostgreSQL container unhealthy

## Backup Policy

- Daily PostgreSQL logical backups at 02:00
- Daily uploads and documents archive at 03:00
- Monthly restore rehearsal using `deploy/scripts/restore-postgres.sh`
- Retention:
  - Local: 14 days
  - Object storage: 90 days or more

## Restore Drill

1. Provision a temporary VPS or staging host.
2. Restore `.env` values required for storage and database access.
3. Start `docker-compose.production.yml`.
4. Restore the latest database dump.
5. Restore the uploads archive.
6. Run smoke tests for login, product browse, quotation, invoice, and payment webhook verification.

## Security Operations

- Keep `ADMIN_IP_ALLOWLIST` aligned with office/VPN IPs.
- Keep `/etc/nginx/snippets/bhavy-admin-allowlist.conf` in sync with the same IPs.
- Rotate JWT, payment, email, cloud, and messaging secrets every 90 days or on personnel change.
- Review PM2, Nginx, and application logs weekly for auth spikes and suspicious admin access attempts.

## Incident Priorities

- `P1`: site down, payment failures, invoice corruption, or database outage
- `P2`: admin workflow blocked, lead/RFQ failures, or notification outage
- `P3`: content defect, catalog asset issue, or analytics/report mismatch
