#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 /path/to/backup.dump" >&2
  exit 1
fi

ENV_FILE="${ENV_FILE:-/etc/bhavy-traders/bhavy-traders.env}"
BACKUP_FILE="$1"

if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "Backup file not found: ${BACKUP_FILE}" >&2
  exit 1
fi

set -a
source "${ENV_FILE}"
set +a

container_name="${POSTGRES_CONTAINER_NAME:-bhavy-traders-postgres-prod}"

cat "${BACKUP_FILE}" | docker exec -i "${container_name}" pg_restore \
  -U "${POSTGRES_USER}" \
  -d "${POSTGRES_DB}" \
  --clean \
  --if-exists \
  --no-owner

echo "Restore completed from ${BACKUP_FILE}"
