# Testing Checklist

## Automated Verification

- [x] API Prisma client generation and schema compile validation.
- [x] API lint, unit tests, e2e tests and production build.
- [x] API production dependency audit.
- [x] Web lint, Playwright desktop/mobile smoke tests and production build.
- [x] Web production dependency audit.
- [x] Inspect local register, checkout, success/error and 404 pages in a browser.
- [x] API origin-guard coverage for access/refresh cookie mutating requests.
- [x] Same-as-billing checkout saved-address flow on desktop and mobile Playwright.
- [x] Standalone build catalog PDF exclusion when external catalog storage is configured.
- [x] Local Docker compose rebuild/start after Docker Desktop repair.
- [x] Local Docker health checks for web, API, Postgres, Redis, and same-origin API proxy.
- [x] Vercel production deployment serves `/`, `/admin`, and `/admin/reports` after correcting root directory.
- [x] Product image reference scan found no missing referenced product/category/brand assets.
- [x] Web lint and production build passed after product image/admin request changes.
- [x] Standalone web proxy smoke saved public support and bulk order requests and authenticated admin endpoints saw both records.
- [x] Browser smoke verified product image frames load, FAQ/returns forms render, and admin Requests shows lead, bulk, notify-me, and delivery sections after admin login.
- [x] API lint and production build passed after adding Vercel API entry support.
- [x] Focused order service tests passed after quote line-item validation fix.
- [x] Prisma generate and API build passed after adding Supabase `DIRECT_URL` support.

Production database migration execution and real provider delivery remain post-deployment validation steps because production credentials were not supplied.

## Post-Deployment Verification

- [ ] GitHub device login completed and clean private repository pushed without bundled catalog PDFs.
- [ ] Supabase CLI authenticated, project created, PostgreSQL `DATABASE_URL` captured securely, and public catalog bucket created.
- [ ] API backend service created from the Git-backed repo or authenticated hosting CLI/API, with all production env vars set.
- [ ] Netlify production env completed: `API_INTERNAL_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and `NEXT_PUBLIC_CATALOG_ASSET_BASE_URL`.
- [ ] API `/api/v1/public/health` responds from the deployed backend.
- [ ] Registration OTP sends through Brevo; wrong/expired/resend behavior works.
- [ ] Turnstile rejects missing/invalid tokens when enabled.
- [ ] Contact, support, RFQ, bulk and notify-me records save and appear to admin with delivery status.
- [ ] COD order writes address snapshots, decrements stock and displays actual order/invoice references.
- [ ] Cancellation restores normal-order stock only once.
- [ ] Email and WhatsApp success/failure/manual statuses are visible and retriable.
- [ ] Netlify desktop/mobile routes, images, robots and sitemap render correctly.
