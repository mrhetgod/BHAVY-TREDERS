#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${ENV_FILE:-/etc/bhavy-traders/bhavy-traders.env}"
ASSET_DIR="${ASSET_DIR:-/srv/bhavy-traders/storage}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/bhavy-traders/uploads}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

set -a
source "${ENV_FILE}"
set +a

mkdir -p "${BACKUP_DIR}" "${ASSET_DIR}"

timestamp="$(date +%F-%H%M%S)"
archive_file="${BACKUP_DIR}/bhavy-traders-uploads-${timestamp}.tar.gz"

tar -czf "${archive_file}" -C "${ASSET_DIR}" .

find "${BACKUP_DIR}" -type f -name '*.tar.gz' -mtime +"${RETENTION_DAYS}" -delete

if [[ -n "${BACKUP_S3_URI:-}" ]]; then
  aws s3 cp "${archive_file}" "${BACKUP_S3_URI}/$(basename "${archive_file}")"
fi

echo "Upload backup created at ${archive_file}"
