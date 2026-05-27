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
