# Production Deployment: Free Subdomain Launch

## Selected Plan

Use Netlify for the Next.js website at `https://<site-name>.netlify.app`, Render for the Nest API at `https://<api-name>.onrender.com`, and Supabase PostgreSQL plus Storage. This matches the current separate web/API architecture and avoids requiring a custom domain.

Before deploying the passkey authentication release, follow `docs/PRODUCTION_AUTH_DEPLOYMENT.md` for the Supabase migration verification SQL, Turnstile fail-closed checks, and post-deploy auth test cases.

Render's free web service can sleep during inactivity and is not a high-availability production SLA. It is suitable for initial launch validation and light traffic; upgrade the API service when consistent response time becomes necessary.

## Frontend: Netlify

1. Import the repository in Netlify. The included `netlify.toml` builds `apps/web`.
2. Add the web environment variables from `.env.production.example`, using the real Netlify and Render subdomains.
3. Set `API_INTERNAL_URL=https://<api-name>.onrender.com/api/v1`.
4. Deploy and verify `/`, `/products`, `/register`, `/checkout`, `/contact`, `/support`, `/account/profile`, and `/admin`.

Browser calls remain same-origin through `/api/v1/*`; the Next route handler forwards requests to Render and preserves secure HTTP-only authentication cookies.

## Backend: Render

1. Create a Blueprint from `render.yaml` or configure a Node web service rooted at `apps/api`.
2. Build command: `npm ci && npm run prisma:generate && npm run build`.
3. Start command: `npx prisma migrate deploy && npm run start:prod`.
4. Health check: `GET https://<api-name>.onrender.com/api/v1/public/health`.
5. Add API variables from `.env.production.example`; keep secrets only in Render.

Use Brevo Email API rather than SMTP on Render free hosting because common SMTP ports are blocked.

## Database: Supabase PostgreSQL

1. Create a Supabase project and copy a server-side PostgreSQL connection URL to Render as `DATABASE_URL`.
2. Run `npx prisma migrate deploy` through Render deployment; migration `0006_communication_profile_system` backfills verification for current active customers, migrates complete legacy flat addresses to saved defaults, and adds address snapshots and notification logs.
3. Run the idempotent catalog bootstrap once from a trusted shell after migrations: `CATALOG_ASSET_BASE_URL=https://your-project.supabase.co/storage/v1/object/public/catalogs npm --prefix apps/api run prisma:bootstrap-catalog`. It creates or updates catalog/master records and only creates missing initial inventory rows; it does not delete records or create sample orders/users.
4. Create an administrator through the one-time bootstrap command:

```powershell
$env:ADMIN_BOOTSTRAP_EMAIL="owner@example.com"
$env:ADMIN_BOOTSTRAP_PASSWORD="Use-a-new-strong-password-123!"
npm --prefix apps/api run prisma:bootstrap-admin
```

Remove those bootstrap variables immediately after the admin is created, then sign in and rotate the password from a private machine. The demo seed requires `ALLOW_DEMO_SEED=true` and must never be run on real data.
5. Schedule periodic database exports because free-tier backup retention is limited.

## Images And Catalog Documents

Product images under `apps/web/public` remain deployable static assets where reasonably sized. Upload the PDF files from `apps/web/public/catalogs` to a public Supabase Storage `catalogs` bucket using the same filenames and set `NEXT_PUBLIC_CATALOG_ASSET_BASE_URL`. Catalog links automatically resolve to that base URL, and the standalone build skips local catalog PDFs when the storage base is configured.

## Email And WhatsApp

- Add verified Brevo sender configuration and `ADMIN_NOTIFICATION_EMAIL` only if automatic owner/restock email delivery is intentionally enabled.
- Configure the official Meta WhatsApp Business Cloud API values to send automatic admin WhatsApp messages.
- Without WhatsApp credentials, saved notification records remain `MANUAL_REQUIRED`, with an admin-only click-to-chat action.
- Keep `NOTIFICATION_RETRY_INTERVAL_MS=300000` and `NOTIFICATION_MAX_ATTEMPTS=3` unless business operations require a different bounded retry policy.
- Customer registration does not require Email or WhatsApp delivery; it creates the account after Turnstile validation and shows the one-time passkey immediately.
- Set up Cloudflare Turnstile in Netlify (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) and Render (`TURNSTILE_SECRET_KEY`) before launch. Production protected submissions fail closed if the server secret is missing, even if `PUBLIC_FORM_PROTECTION_REQUIRED` is accidentally misconfigured.

## SEO Setup

Set `NEXT_PUBLIC_SITE_URL=https://<site-name>.netlify.app` so metadata, canonical URLs, `robots.txt`, and `sitemap.xml` use the public URL. After deployment:

1. Open `https://<site-name>.netlify.app/robots.txt` and `/sitemap.xml`.
2. Add the Netlify site in Google Search Console.
3. Verify ownership using the method Google supplies.
4. Submit the sitemap and request indexing for priority pages.

Google indexing is not guaranteed by code and requires the Search Console step.

## Production Verification

Run locally before deploy:

```powershell
npm --prefix apps/api run prisma:generate
npm --prefix apps/api run build
npm --prefix apps/api test -- --runInBand
npm --prefix apps/api run test:e2e -- --runInBand
npm --prefix apps/web run lint
npm --prefix apps/web run build
npm --prefix apps/web run test:e2e
```

After deployment, test registration/passkey display, login with passkey, profile address updates, inline saved-address COD checkout, contact/support/RFQ/bulk/notify requests, automatic/admin notification retry/status, restock delivery, inventory deduction/restoration, mobile layouts, and API health.

## Manual Actions Required

- Create the Netlify, Render, Supabase, Brevo, and Meta Cloud API accounts and enter their secrets.
- Upload large catalogue documents to storage and update the published links.
- Run production migrations and create the first real admin without demo credentials.
- Create Cloudflare Turnstile site/secret keys and enable public-form protection for launch.
- Verify and submit the public site in Google Search Console.
