#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/srv/bhavy-traders}"

tmpfile="$(mktemp)"
crontab -l 2>/dev/null | grep -v "bhavy-traders backup" > "${tmpfile}" || true

cat <<EOF >> "${tmpfile}"
0 2 * * * ENV_FILE=/etc/bhavy-traders/bhavy-traders.env bash ${APP_DIR}/deploy/scripts/backup-postgres.sh >> /var/log/bhavy-traders/backup-postgres.log 2>&1 # bhavy-traders backup
0 3 * * * ENV_FILE=/etc/bhavy-traders/bhavy-traders.env bash ${APP_DIR}/deploy/scripts/backup-uploads.sh >> /var/log/bhavy-traders/backup-uploads.log 2>&1 # bhavy-traders backup
30 4 1 * * ENV_FILE=/etc/bhavy-traders/bhavy-traders.env bash ${APP_DIR}/deploy/scripts/backup-postgres.sh >> /var/log/bhavy-traders/backup-postgres.log 2>&1 # bhavy-traders backup
EOF

crontab "${tmpfile}"
rm -f "${tmpfile}"

echo "Backup cron jobs installed."
