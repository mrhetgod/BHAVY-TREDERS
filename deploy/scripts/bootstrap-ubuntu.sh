#!/usr/bin/env bash
set -euo pipefail

APP_USER="${APP_USER:-bhavy}"
APP_DIR="${APP_DIR:-/srv/bhavy-traders}"
NODE_MAJOR="${NODE_MAJOR:-22}"

apt update
apt upgrade -y

apt install -y \
  ca-certificates \
  curl \
  fail2ban \
  git \
  gnupg \
  nginx \
  ufw \
  certbot \
  python3-certbot-nginx \
  unzip \
  zip \
  jq \
  awscli \
  docker.io \
  docker-compose-plugin

mkdir -p /etc/apt/keyrings
curl -fsSL "https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key" \
  | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" \
  > /etc/apt/sources.list.d/nodesource.list

apt update
apt install -y nodejs
npm install -g pm2

if ! id -u "${APP_USER}" >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" "${APP_USER}"
fi

mkdir -p "${APP_DIR}" /etc/bhavy-traders /var/log/bhavy-traders /var/backups/bhavy-traders/{postgres,uploads} /var/www/certbot
chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}" /var/log/bhavy-traders /var/backups/bhavy-traders

usermod -aG docker "${APP_USER}"

systemctl enable --now docker
systemctl enable --now nginx
systemctl enable --now fail2ban

ufw allow OpenSSH
ufw allow "Nginx Full"
ufw --force enable

cat <<EOF
Bootstrap complete.

Next steps:
1. Upload or clone the project into ${APP_DIR}
2. Copy .env.production.example to /etc/bhavy-traders/bhavy-traders.env and replace every placeholder secret
3. Start database/cache:
   docker compose -f ${APP_DIR}/docker-compose.production.yml --env-file /etc/bhavy-traders/bhavy-traders.env up -d
4. Run deployment:
   APP_DIR=${APP_DIR} ENV_FILE=/etc/bhavy-traders/bhavy-traders.env bash ${APP_DIR}/deploy/scripts/deploy-vps.sh
5. Enable PM2 on reboot:
   pm2 startup && pm2 save
EOF
