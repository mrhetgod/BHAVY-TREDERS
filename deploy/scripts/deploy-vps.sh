#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/srv/bhavy-traders}"
ENV_FILE="${ENV_FILE:-/etc/bhavy-traders/bhavy-traders.env}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.production.yml}"

cd "${APP_DIR}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Environment file not found: ${ENV_FILE}" >&2
  exit 1
fi

bash deploy/scripts/validate-env.sh "${ENV_FILE}"

set -a
source "${ENV_FILE}"
export BHAVY_APP_DIR="${APP_DIR}"
set +a

mkdir -p /var/log/bhavy-traders /var/backups/bhavy-traders/postgres /var/backups/bhavy-traders/uploads

docker compose -f "${COMPOSE_FILE}" --env-file "${ENV_FILE}" up -d postgres redis

npm --prefix apps/api ci
npm --prefix apps/web ci
npm run prisma:generate
(
  cd apps/api
  npx prisma migrate deploy
)
npm run build

pm2 startOrReload deploy/pm2/ecosystem.config.cjs --env production
pm2 save

curl --fail http://127.0.0.1:4000/api/v1/public/health >/dev/null
curl --fail http://127.0.0.1:3000 >/dev/null

echo "Deployment completed successfully."
