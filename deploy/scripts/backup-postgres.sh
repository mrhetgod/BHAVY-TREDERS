#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${ENV_FILE:-/etc/bhavy-traders/bhavy-traders.env}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/bhavy-traders/postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

set -a
source "${ENV_FILE}"
set +a

mkdir -p "${BACKUP_DIR}"

timestamp="$(date +%F-%H%M%S)"
backup_file="${BACKUP_DIR}/bhavy-traders-${timestamp}.dump"
container_name="${POSTGRES_CONTAINER_NAME:-bhavy-traders-postgres-prod}"

docker exec "${container_name}" pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -Fc > "${backup_file}"

find "${BACKUP_DIR}" -type f -name '*.dump' -mtime +"${RETENTION_DAYS}" -delete

if [[ -n "${BACKUP_S3_URI:-}" ]]; then
  aws s3 cp "${backup_file}" "${BACKUP_S3_URI}/$(basename "${backup_file}")"
fi

echo "PostgreSQL backup created at ${backup_file}"
