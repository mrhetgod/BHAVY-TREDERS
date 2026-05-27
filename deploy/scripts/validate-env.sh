#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${1:-/etc/bhavy-traders/bhavy-traders.env}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Environment file not found: ${ENV_FILE}" >&2
  exit 1
fi

set -a
source "${ENV_FILE}"
set +a

required_vars=(
  NEXT_PUBLIC_SITE_URL
  NEXT_PUBLIC_APP_URL
  NEXT_PUBLIC_API_URL
  APP_ORIGIN
  CORS_ORIGINS
  DATABASE_URL
  REDIS_URL
  POSTGRES_DB
  POSTGRES_USER
  POSTGRES_PASSWORD
  JWT_ACCESS_SECRET
  JWT_REFRESH_SECRET
  SMTP_HOST
  SMTP_PORT
  SMTP_USER
  SMTP_PASSWORD
  SMTP_FROM
  RAZORPAY_KEY_ID
  RAZORPAY_KEY_SECRET
  STRIPE_SECRET_KEY
  STRIPE_WEBHOOK_SECRET
  AWS_S3_BUCKET
  AWS_ACCESS_KEY_ID
  AWS_SECRET_ACCESS_KEY
  AWS_REGION
)

optional_vars=(
  BACKUP_S3_URI
  ADMIN_IP_ALLOWLIST
  TWILIO_ACCOUNT_SID
  TWILIO_AUTH_TOKEN
  TWILIO_WHATSAPP_FROM
  SMS_PROVIDER
  SMS_FROM
  SENTRY_DSN
  NEXT_PUBLIC_SENTRY_DSN
)

missing=()
placeholder=()

for var_name in "${required_vars[@]}"; do
  value="${!var_name:-}"
  if [[ -z "${value}" ]]; then
    missing+=("${var_name}")
    continue
  fi

  lowercase_value="$(printf "%s" "${value}" | tr '[:upper:]' '[:lower:]')"
  if [[ "${lowercase_value}" == *"replace"* ]] || [[ "${lowercase_value}" == *"example.com"* ]]; then
    placeholder+=("${var_name}")
  fi
done

if (( ${#missing[@]} > 0 )); then
  printf 'Missing required env vars:\n' >&2
  printf ' - %s\n' "${missing[@]}" >&2
  exit 1
fi

if (( ${#placeholder[@]} > 0 )); then
  printf 'Placeholder values still present:\n' >&2
  printf ' - %s\n' "${placeholder[@]}" >&2
  exit 1
fi

for var_name in "${optional_vars[@]}"; do
  if [[ -z "${!var_name:-}" ]]; then
    echo "Warning: optional variable ${var_name} is empty." >&2
  fi
done

echo "Environment validation passed for ${ENV_FILE}"
