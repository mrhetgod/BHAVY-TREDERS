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
- [x] Browser smoke verified product image frames load, FAQ/returns forms render, and the earlier combined admin Requests page showed lead, bulk, notify-me, and delivery sections after admin login.
- [x] Prisma schema validation passed for passkey/security migration.
- [x] API auth unit tests cover passkey login, generic failed login, unverified-login generic error, immediate passkey registration without OTP challenge creation, admin forgot-password blocking, and refresh-token failure behavior.
- [x] API Turnstile tests cover production fail-closed behavior, missing token, valid action, wrong action, and missing server secret.
- [x] API lint and production build passed after passkey auth changes.
- [x] Web lint and production build passed after login/register/recovery/admin security UI changes.
- [x] Production auth risk checker added and confirmed it fails local placeholder configuration without printing secret values.
- [x] API lint, API unit tests, API build, web lint, web build, diff whitespace check, and built route smoke passed after admin-only order/bulk/RFQ/inquiry routing changes.
- [x] Register/login forms now show persistent inline failures and time out stalled auth requests instead of relying only on temporary toast messages.
- [x] Register same-as-billing flow no longer validates hidden shipping-address fields before submit.
- [x] Local built browser fill-submit verified same-as-billing registration reaches the visible Turnstile/security error instead of hidden shipping validation.

Production database migration execution and real provider delivery remain post-deployment validation steps because production credentials were not supplied.

## Post-Deployment Verification

- [ ] GitHub device login completed and clean private repository pushed without bundled catalog PDFs.
- [ ] Supabase CLI authenticated, project created, PostgreSQL `DATABASE_URL` captured securely, and public catalog bucket created.
- [ ] Render API service created from the Git-backed repo or authenticated Render CLI/API, with all production env vars set.
- [ ] Netlify production env completed: `API_INTERNAL_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and `NEXT_PUBLIC_CATALOG_ASSET_BASE_URL`.
- [ ] API `/api/v1/public/health` responds from Render.
- [ ] Registration creates the account after Turnstile and shows the passkey immediately; no email/mobile OTP step appears.
- [ ] Registration works without production email-provider variables because OTP delivery is no longer part of account creation.
- [ ] Registration passkey copy button works, and continue stays disabled until the saved checkbox is selected.
- [ ] Login succeeds with correct email + mobile + password + passkey, fails generically with wrong passkey/mobile/password, and lockout appears after repeated failures.
- [ ] Forgot password succeeds for a customer with email + mobile + passkey, rejects admin/staff roles, and the user can log in with the new password.
- [ ] Lost-passkey request appears in `/admin/security`; admin approval shows a new passkey once and the old passkey no longer works.
- [ ] Security logs appear in `/admin/security` for registration/login/recovery/passkey events.
- [ ] Turnstile rejects missing/invalid tokens when enabled.
- [ ] Contact/support inquiries, RFQ, bulk requests, and orders save and appear in their separate admin dashboards.
- [ ] Business admin email/WhatsApp delivery stays disabled unless `ADMIN_OUTBOUND_NOTIFICATIONS_ENABLED=true` is intentionally set.
- [ ] COD order writes address snapshots, decrements stock and displays actual order/invoice references.
- [ ] Cancellation restores normal-order stock only once.
- [ ] Email and WhatsApp success/failure/manual statuses are visible and retriable.
- [ ] Netlify desktop/mobile routes, images, robots and sitemap render correctly.
