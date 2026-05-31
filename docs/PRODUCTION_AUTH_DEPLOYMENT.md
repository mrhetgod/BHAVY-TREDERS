# Production Auth Deployment

This runbook covers the passkey authentication migration, Supabase database checks, Turnstile fail-closed setup, and web/API redeploy steps.

## Detected Architecture

- Web: Next.js app in `apps/web`.
- API: NestJS app in `apps/api`.
- Database: PostgreSQL through `DATABASE_URL`; production target is Supabase PostgreSQL.
- Migrations: Prisma migrations in `apps/api/prisma/migrations`.
- API deployment: `render.yaml` runs `npx prisma migrate deploy && npm run start:prod`.
- Web deployment: root `vercel.json` and `apps/web/vercel.json` support Vercel; `netlify.toml` supports Netlify.
- Docker: local/VPS compose files exist, but production launch path currently uses hosted web/API plus Supabase.

## Preflight Check

Run this before deploying. It prints only pass/fail status, never secret values.

```bash
npm run check:production-auth
```

Expected critical passes:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `APP_ORIGIN`
- `CORS_ORIGINS`
- `API_INTERNAL_URL`
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY`
- `PUBLIC_FORM_PROTECTION_REQUIRED=true`
- `AUTH_COOKIE_SECURE=true`

Note: this project does not use Supabase JavaScript anon/service-role keys for app auth. Supabase is used as PostgreSQL through `DATABASE_URL`.

## Migration

Migration file:

```text
apps/api/prisma/migrations/0007_passkey_security_system/migration.sql
```

This migration:

- Adds only hashed passkey storage: `User.passkeyHash`.
- Adds login/recovery cooldown fields.
- Adds passkey timestamps and status metadata.
- Adds `SecurityLog`.
- Adds `PasskeyResetRequest`.
- Adds indexes for admin/security operations.

It does not delete users, orders, admin accounts, sessions, or existing auth fields.

### Option A: Prisma Deploy To Supabase

Use this option for this codebase because migrations are Prisma migrations.

PowerShell:

```powershell
$env:DATABASE_URL="postgresql://postgres.PROJECT_REF:PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres?pgbouncer=true&connection_limit=10"
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
npx prisma generate --schema apps/api/prisma/schema.prisma
```

Bash:

```bash
export DATABASE_URL='postgresql://postgres.PROJECT_REF:PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres?pgbouncer=true&connection_limit=10'
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
npx prisma generate --schema apps/api/prisma/schema.prisma
```

Render also runs `npx prisma migrate deploy` on service start through `render.yaml`, but running it manually once before launch makes the database state explicit.

### Option B: Supabase SQL Editor

Manual action required when you are not running Prisma deploy:

1. Open Supabase Dashboard.
2. Open your project.
3. Go to SQL Editor.
4. Open `apps/api/prisma/migrations/0007_passkey_security_system/migration.sql`.
5. Paste the full SQL.
6. Run it once.
7. Run the verification SQL below.

Do not run the same migration twice.

### Option C: Supabase CLI

Use only if you maintain Supabase migration files for this project.

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

For the current repository, Prisma deploy is the safer primary path because the migration history is under `apps/api/prisma/migrations`.

## Supabase Verification SQL

Check required auth columns:

```sql
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'User'
  and column_name in (
    'passkeyHash',
    'passkeyCreatedAt',
    'passkeyLastRotatedAt',
    'passkeyMustRotate',
    'failedLoginAttempts',
    'loginLockedUntil',
    'failedRecoveryAttempts',
    'recoveryLockedUntil',
    'lastLoginAt',
    'lastPasswordChangedAt',
    'accountStatus'
  )
order by column_name;
```

Confirm no plaintext passkey column exists:

```sql
select column_name
from information_schema.columns
where table_schema = 'public'
  and table_name = 'User'
  and lower(column_name) like '%passkey%'
order by column_name;
```

Expected result includes hash/timestamp/status fields only. There must be no column named `passkey`.

Check security tables:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('SecurityLog', 'PasskeyResetRequest');
```

Check indexes:

```sql
select tablename, indexname
from pg_indexes
where schemaname = 'public'
  and tablename in ('User', 'SecurityLog', 'PasskeyResetRequest')
  and (
    indexname like '%passkey%'
    or indexname like '%SecurityLog%'
    or indexname like '%loginLockedUntil%'
    or indexname like '%recoveryLockedUntil%'
    or indexname like '%phone%'
  )
order by tablename, indexname;
```

Check recent security events after testing:

```sql
select "eventType", success, message, "createdAt"
from "SecurityLog"
order by "createdAt" desc
limit 20;
```

## Turnstile Setup

Create Cloudflare Turnstile keys for the final production domain.

Web/public env:

```text
NEXT_PUBLIC_TURNSTILE_SITE_KEY=public-site-key
```

API/server env:

```text
PUBLIC_FORM_PROTECTION_REQUIRED=true
TURNSTILE_SECRET_KEY=secret-key
```

Fail-closed behavior:

- Production API requires Turnstile even if `PUBLIC_FORM_PROTECTION_REQUIRED` is accidentally false.
- Missing `TURNSTILE_SECRET_KEY` rejects protected API submissions.
- Missing `NEXT_PUBLIC_TURNSTILE_SITE_KEY` shows a safe error and blocks protected frontend form submission.
- Missing or invalid Turnstile token rejects with: `Security verification failed. Please refresh and try again.`
- `TURNSTILE_SECRET_KEY` must never be placed in web/client env.

Protected routes include:

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/passkey-reset-request`
- `POST /api/v1/public/leads`
- `POST /api/v1/public/bulk-orders`
- `POST /api/v1/public/notify-me`
- `POST /api/v1/orders/guest`

Admin passkey approval is protected by admin auth/origin guards, not Turnstile.

## API Redeploy

Render:

1. Set API env vars from `.env.production.example`.
2. Ensure `DATABASE_URL` points to Supabase PostgreSQL.
3. Ensure `TURNSTILE_SECRET_KEY` is set.
4. Ensure `APP_ORIGIN` and `CORS_ORIGINS` match the web URL.
5. Deploy from Git or click manual deploy.
6. Render start command runs migrations automatically:

```bash
npx prisma migrate deploy && npm run start:prod
```

Health check:

```bash
curl https://YOUR_API_HOST/api/v1/public/health
```

Docker/VPS:

```bash
docker compose -f docker-compose.production.yml --env-file .env.production up -d
npm --prefix apps/api run prisma:generate
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
```

## Web Redeploy

Vercel:

1. Set web env vars in Project Settings.
2. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` must be set before build.
3. Redeploy after changing public env vars.

```bash
vercel --prod
```

Netlify:

1. Set web env vars in Site configuration.
2. Redeploy after changing public env vars.

```bash
netlify deploy --build --prod
```

Required web env:

```text
NEXT_PUBLIC_SITE_URL=https://your-site.example
NEXT_PUBLIC_APP_URL=https://your-site.example
NEXT_PUBLIC_API_URL=/api/v1
API_INTERNAL_URL=https://your-api.example/api/v1
NEXT_PUBLIC_TURNSTILE_SITE_KEY=public-site-key
NEXT_PUBLIC_CATALOG_ASSET_BASE_URL=https://your-project.supabase.co/storage/v1/object/public/catalogs
```

## Post-Deploy Tests

Register:

1. Register with valid Turnstile.
2. Register without Turnstile token fails.
3. Register with invalid token fails.
4. Passkey is generated immediately after successful Turnstile and registration validation.
5. Passkey is shown once only.
6. Database stores only `passkeyHash`, not plaintext passkey.

Forgot password:

1. Valid email + mobile + passkey + Turnstile resets a customer password.
2. Missing Turnstile is blocked.
3. Invalid Turnstile is blocked.
4. Wrong passkey is blocked.
5. Admin/staff reset from user forgot-password page is blocked.

Lost passkey:

1. Request appears in `/admin/security`.
2. Admin approval shows a new passkey once.
3. Old passkey stops working.
4. `SecurityLog` records request and approval.

Production config:

1. Temporarily remove `TURNSTILE_SECRET_KEY` in staging and redeploy API.
2. Protected API submissions fail closed.
3. Temporarily remove `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in staging and redeploy web.
4. Protected frontend forms block submission.
5. Restore keys and redeploy.
6. Test successful submissions again.

Supabase:

1. Migration columns exist.
2. `SecurityLog` inserts records.
3. No plaintext passkey column exists.
4. Existing users can do first-login passkey setup.
5. Admin account remains protected.

## Rollback Notes

- Do not drop passkey/security columns after users have generated passkeys unless you intentionally disable the passkey system in code first.
- If deployment fails before traffic, rollback web/API deployment to the previous build.
- If migration applied but API rollback occurs, old code ignores the extra nullable columns and new tables.
- If Turnstile blocks all submissions, confirm both public site key and server secret match the same Cloudflare Turnstile widget/domain.

## Common Errors

- `Security verification failed. Please refresh and try again.`: missing/expired/invalid Turnstile token, missing production keys, wrong widget action, or token replay.
- Vercel/Netlify public key not updating: redeploy after changing `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
- API health works but forms fail: check `TURNSTILE_SECRET_KEY`, `APP_ORIGIN`, `CORS_ORIGINS`, and proxy `API_INTERNAL_URL`.
- Migration already applied: do not rerun SQL Editor manually; use verification SQL instead.
