# AI Work Log

## 2026-05-26 - Communication, Accounts And Launch Readiness

- Added transactional notification outbox/delivery support for contact, support, RFQ, bulk, notify-me and completed order records with Brevo Email and official WhatsApp Cloud API/manual fallback, bounded retry, and logged restock delivery.
- Added verified OTP registration, saved address CRUD/defaults, inline checkout address entry/same-as-billing selection, order snapshots, profile summaries, COD-only checkout and single-restoration stock cancellation behavior.
- Hardened quote ordering/creation, authenticated write origin checks, proxy failure behavior, admin IP handling, seed safety, login redirects and public Turnstile verification.
- Made admin stock adjustments atomic across inventory, product state, history, and audit records.
- Removed visible fake ratings/payment choices/fake operational order and invoice fallbacks; made account quotation/invoice screens use live API data.
- Replaced unverified public testimonials and simulated portal KPI cards with factual sector/contact and access-overview content.
- Removed unconnected generic admin module surfaces and synthetic payment identifiers; added an authenticated customer directory and made COD status report order-backed references.
- Prepared Netlify/Render/Supabase deployment configuration and provider/environment documentation.

## Validation Completed

- API Prisma generation, lint, build, unit tests (33), endpoint tests (4), and production dependency audit passed.
- Web lint, build, responsive Playwright flows (14), and production dependency audit passed.
- Local browser checks covered registration, COD checkout confirmation details, error/not-found behavior, and mobile layouts.

## Remaining Manual Actions

- Supply Supabase, Netlify, Render, Brevo, Meta WhatsApp and Cloudflare Turnstile account credentials.
- Apply production migrations, create the private administrator, move large catalog PDFs to Supabase Storage, smoke test provider delivery, and submit sitemap in Google Search Console.

## 2026-05-26 - Free-Subdomain Launch Gap Closure

- Added configurable Supabase Storage catalog URL resolution, brand favicon/Apple/OG SVG assets, non-custom-domain SEO URL defaults, and standalone build PDF exclusion when an external catalog base URL is configured.
- Hardened the Next same-origin API proxy to preserve multiple upstream `Set-Cookie` headers and return clean `503` API outage responses.
- Expanded cookie-origin protection to refresh/logout, public optional-auth writes, and admin order status writes; added guard tests for access and refresh cookies.
- Added idempotent production catalog bootstrap and one-time secure admin bootstrap scripts, package commands, Render/env/docs wiring.
- Fixed checkout same-as-billing saved-address submission so disabled shipping select controls still send the intended shipping address ID.

## Validation Completed In This Pass

- API lint, build, unit tests (38), and e2e tests (4) passed.
- Web lint, build, and Playwright desktop/mobile smoke tests (16) passed.
- Verified standalone runtime asset copy excludes local catalog PDFs when `NEXT_PUBLIC_CATALOG_ASSET_BASE_URL` is set.

## 2026-05-26 - Vercel Launch Attempt

- Logged in to Vercel CLI as `patelvipulbhai97-7062` using device login.
- Verified the only available Vercel scope is `patelvipulbhai97-7062's projects` and its authenticated billing plan is `hobby`.
- Did not deploy Bhavy Traders to Vercel because Vercel Hobby is restricted to personal/non-commercial use and this is a commercial business website.
- Added Vercel project config and `.vercelignore` in `apps/web` so a Pro/Enterprise deploy can exclude bundled catalog PDFs and use normal Next.js build settings once a paid team is available.

## 2026-05-26 - Netlify Launch Setup

- Logged in to Netlify CLI through the approved account ticket for `patelvipulbhai97@gmail.com`.
- Created and linked the Netlify project `bhavya-traders`.
- Reserved the public frontend URL `https://bhavya-traders.netlify.app` and admin URL `https://app.netlify.com/projects/bhavya-traders`.
- Set known production frontend environment values on Netlify: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_URL`, and `NEXT_PUBLIC_API_URL=/api/v1`.
- Confirmed local `.env` is development-only: database and app origins point to localhost, so it cannot be used for live Render/Supabase launch.
- Started Supabase CLI login; launch is blocked until Supabase verification/access and live project credentials are provided.

## 2026-05-26 - GitHub Private Upload Preparation

- Installed GitHub CLI 2.92.0 with winget because `gh` was not available in the shell.
- Confirmed the current project has no GitHub remote configured.
- Found tracked catalog PDFs larger than GitHub's 100 MB file limit; prepared a clean upload snapshot without `apps/web/public/catalogs/*.pdf`.
- Added `apps/web/public/catalogs/*.pdf` to the root `.gitignore` so downloadable catalogs stay out of the source repo and move to Supabase Storage.
- Created a clean local upload repository at `C:\Users\patel\AppData\Local\Temp\bhavy-traders-github-upload-20260526161947` with commit `a453de6 Initial Bhavy Traders production launch repo`.
- GitHub browser device login was started but not completed, so private repository creation and push are pending account approval.

## 2026-05-27 - Local Docker Recovery And Start

- Docker Desktop initially failed because `com.docker.service` was stopped and the Linux engine stayed in `starting` with API `500` responses.
- Started `com.docker.service` through elevated Windows approval, after which Docker Desktop reported `running`.
- Rebuilt and restarted the full compose stack with `npm run docker:up`.
- Verified healthy containers for Postgres, Redis, API, and web.
- Verified `http://localhost:4000/api/v1/public/health`, `http://localhost:3000`, and same-origin proxy `http://localhost:3000/api/v1/public/health`.

## 2026-05-27 - Vercel 404 Deployment Fix

- Diagnosed `https://bhavy-treders.vercel.app` returning Vercel platform `404: NOT_FOUND`.
- Confirmed the connected GitHub repo initially contained only a README, so Vercel produced a ready deployment with no real Next.js app output.
- Copied the real project into the connected GitHub repo `mrhetgod/BHAVY-TREDERS`, excluding bundled catalog PDFs over GitHub's file-size limit.
- Added root `vercel.json` and updated Vercel project settings to `rootDirectory=apps/web` and `framework=nextjs`.
- Fixed `apps/web/.vercelignore` so the `admin/reports` source route is not accidentally excluded by a broad `reports` pattern.
- Verified production routes return `200`: `/`, `/admin`, and `/admin/reports`.
- Remaining expected production gap: `/api/v1/*` returns `503` until a live API backend URL is configured.

## 2026-05-27 - Product Images And Request Admin Wiring

- Reworked product visual frames so product cards and detail pages use consistent full-contain image boxes with skeleton loading and broken-image fallback.
- Added catalog product-card skeletons while live products load.
- Added support request forms to FAQ and Return & Refund Policy pages and preserved the submitting source page for all public lead forms.
- Expanded the admin Requests page to show lead submissions, bulk order requests, notify-me requests, and notification delivery status together.
- Added bulk request delivery/note visibility to the dedicated admin Bulk Orders page.
- Hardened the Next API proxy by stripping the `Expect` request header before forwarding POST requests.
- Verified no missing referenced product/category/brand image paths.
- Verified public support and bulk submissions save through the Next proxy and appear in authenticated admin endpoints.

## 2026-05-30 - Customer Passkey Authentication System

- Added Prisma migration `0007_passkey_security_system` for hashed passkeys, login/recovery lockout fields, `SecurityLog`, and `PasskeyResetRequest`.
- Added secure passkey generation in `BT-XXXX-XXXX-XXXX-XXXX` format, bcrypt passkey hashing, mobile/passkey normalization, generic login/recovery failures, and account cooldowns.
- Kept email OTP registration, but now creates and returns a one-time passkey only after OTP verification creates the actual user.
- Updated login to require email, mobile, password, and stored passkey; legacy accounts without a passkey get a one-time first-login passkey setup.
- Added no-OTP user forgot-password flow requiring email, mobile, passkey, and strong new password; admin/staff roles are blocked from that user route.
- Added lost-passkey request flow and protected admin approval/rejection endpoints. Admin approval rotates the hash and returns the new passkey once.
- Added frontend passkey card with copy button and saved-confirmation checkbox, updated login/register forms, created `/forgot-password`, `/lost-passkey`, account security status, and `/admin/security`.
- Verified Prisma client generation, Prisma schema validation, API lint, API build, targeted auth tests, web lint, and web production build.

## 2026-05-30 - Production Auth Risk Defense

- Hardened `PublicFormProtectionService` so production protected submissions require Turnstile even if `PUBLIC_FORM_PROTECTION_REQUIRED` is accidentally false.
- Standardized safe user-facing Turnstile failures to `Security verification failed. Please refresh and try again.` while logging missing production configuration server-side.
- Added frontend production submission blocking when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is missing or no token is present for register, recovery, public lead, bulk order, notify-me, and guest checkout flows.
- Added `scripts/check-production-auth-risk.js` and `npm run check:production-auth` to validate production env readiness without printing secrets.
- Added `docs/PRODUCTION_AUTH_DEPLOYMENT.md` with Supabase migration options, verification SQL, Turnstile setup, web/API redeploy steps, post-deploy tests, rollback notes, and common errors.
- Updated env examples and deployment docs to clarify that Supabase JS keys are not used and production auth relies on `DATABASE_URL`, JWT secrets, and Turnstile site/secret keys.
- Verified Prisma schema validation, API Turnstile/auth tests, API lint/build, web lint/build, and diff whitespace checks.

## 2026-05-31 - Admin-Only Request Routing

- Disabled business admin email/WhatsApp dispatch by default with `ADMIN_OUTBOUND_NOTIFICATIONS_ENABLED=false`; direct customer/auth email paths remain separate.
- Split admin request operations into clearer surfaces: Orders, Bulk Orders, RFQ, and Inquiries instead of one mixed request desk.
- Added searchable/filterable, summary-card admin views for normal orders, bulk orders, RFQs, and inquiries so submitted records are easier to read and process from the admin panel.
- Updated env examples and project memory to make the admin dashboard the default source of truth for order/bulk/RFQ/inquiry submissions.

## 2026-05-31 - Registration Failure Visibility

- Found production registration could not reach the OTP step because the API project had no configured OTP email provider (`EMAIL_PROVIDER`, `EMAIL_FROM`, `BREVO_API_KEY` or SMTP credentials).
- Found the register form also validated hidden shipping-address fields while "same as billing" was checked, preventing submit before the API call.
- Added API email-delivery preflight before creating a pending registration challenge, so failed email configuration does not create unusable OTP records.
- Added persistent inline register/login errors and request timeouts so auth forms no longer appear frozen when Turnstile, API, or OTP email delivery fails.

## 2026-05-31 - No-OTP Registration Passkey Flow

- Changed customer registration to create the account immediately after Turnstile and server validation; no email/mobile OTP challenge is created.
- Registration now starts the auth cookie session, stores only hashed password/passkey values, and returns the raw passkey once for the frontend passkey-save card.
- Removed the OTP entry/resend step from the register UI and updated user-facing copy/docs so email-provider configuration is not required for account creation.
