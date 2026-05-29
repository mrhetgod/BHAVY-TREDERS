# Project Memory

## Product

Bhavy Traders is a real B2B/B2C industrial cleaning, hygiene and institutional supply platform. The website must favor truthful product/catalog information, GST/RFQ and bulk procurement workflows, reliable admin operations, and practical mobile checkout.

## Architecture

- Web: Next.js 16 App Router and React 19 in `apps/web`.
- API: NestJS 11 with Prisma in `apps/api`.
- Database: PostgreSQL through `DATABASE_URL`; production target is Supabase PostgreSQL.
- Deployment target: Netlify frontend free subdomain, Render API, Supabase Storage for large catalog documents.
- Browser-to-API traffic uses the same-origin Next proxy `/api/v1/*` and server-only `API_INTERNAL_URL`.

## Business Rules

- Launch payment is Cash on Delivery only until a real verified payment integration exists.
- Priced normal orders are recalculated and stock-validated by the server; normal order stock is decremented transactionally and restored once on cancellation.
- RFQ products do not enter priced checkout. Bulk orders are inquiries and do not decrement normal stock.
- Contact, support, RFQ, bulk, notify-me and successfully stored orders create notification logs in the same transaction as the record; delivery failure never loses the business request and receives bounded retry.
- Users can update mobile and addresses, including inline checkout address creation and same-as-billing selection, but identity/email/role/order totals remain protected fields.

## Security Decisions

- Verified email OTP is required for new registration; passwords and OTPs are hashed.
- Protected writes use server-side authentication/ownership checks and production origin validation.
- Official Brevo HTTPS email and Meta WhatsApp Cloud API only; no unofficial WhatsApp automation.
- Official Cloudflare Turnstile is implemented for public writes and guest checkout when enabled.
- Production proxy outages return `503`; local fake-order/lead persistence is not allowed.

## Data Compatibility

Migration `0006_communication_profile_system` marks existing active users as verified and creates default saved addresses only for legacy records containing a complete postal address and phone. Incomplete legacy profiles add a saved address through Profile.

## Launch Bootstrap

- Production catalog setup uses `npm --prefix apps/api run prisma:bootstrap-catalog`; it is idempotent, creates/updates catalog master data, creates missing initial inventory rows, and does not create demo users/orders.
- First admin setup uses `npm --prefix apps/api run prisma:bootstrap-admin` with manually supplied `ADMIN_BOOTSTRAP_*` variables; remove those variables after use.
- Catalog PDF links resolve through `NEXT_PUBLIC_CATALOG_ASSET_BASE_URL` on the web side or `CATALOG_ASSET_BASE_URL` for API/bootstrap scripts. Local `/catalogs/*` remains the dev fallback until Supabase Storage files are uploaded.
- Vercel commercial deployment is allowed only on Pro/Enterprise. The currently authenticated Vercel scope `patelvipulbhai97-7062's projects` is Hobby, so use Netlify free-subdomain path or upgrade/provide a paid Vercel team before deploying there.
- Netlify project is reserved and linked as `bhavya-traders`; live frontend URL will be `https://bhavya-traders.netlify.app` after a successful production deploy. Netlify admin is `https://app.netlify.com/projects/bhavya-traders`.
- Do not deploy the Netlify frontend until `API_INTERNAL_URL`, Turnstile site key, and catalog asset base URL are set. The current local `.env` uses localhost database/app URLs and is not suitable for production.
- GitHub upload must exclude `apps/web/public/catalogs/*.pdf`; one tracked PDF is over 100 MB and GitHub rejects it. Clean upload snapshot exists at `C:\Users\patel\AppData\Local\Temp\bhavy-traders-github-upload-20260526161947` until it is pushed to a private GitHub repo.

## UI And Admin Request Notes

- Product cards and product detail pages should use `ProductVisual` so images stay full-contain inside consistent frames; avoid direct cropped product `<img>` usage for catalog surfaces.
- Public FAQ, contact, support, RFQ, distributor, product-detail, and returns forms should use `LeadForm` with a useful `sourcePage` so admin can understand where the request came from.
- Admin `/admin/leads` is the combined Requests desk: leads, support/contact/RFQ/distributor records, bulk-order requests, notify-me requests, and notification delivery status should remain visible there.
- Dedicated `/admin/bulk-orders` remains the status-management screen for approving, processing, completing, or rejecting bulk requests.

## Vercel API Notes

- `apps/api` now has a Vercel function entry at `api/index.ts` and its own `vercel.json`; deploy it as a separate backend project, not inside the `apps/web` frontend project.
- The web project should keep `NEXT_PUBLIC_API_URL=/api/v1` and set server-only `API_INTERNAL_URL` to the deployed API base URL plus `/api/v1`.
- The API project needs Supabase PostgreSQL `DATABASE_URL` for runtime and `DIRECT_URL` for Prisma migrations/admin tooling, JWT secrets, `APP_ORIGIN=https://bhavy-treders.vercel.app`, `CORS_ORIGINS=https://bhavy-treders.vercel.app`, secure cookies, throttling, and Turnstile/notification envs before live writes are production-ready.
- Current live Vercel URLs: web `https://bhavy-treders.vercel.app`, API `https://bhavy-treders-api.vercel.app`.
- Supabase production project `jtrknjpjcusecmcfsgab` is migrated and catalog-bootstrapped. Runtime `DATABASE_URL` uses the Supabase transaction pooler with Prisma pooler options; `DIRECT_URL` uses the IPv4-compatible session pooler because the direct database host is IPv6-only from this environment.
- The first production `SUPER_ADMIN` account was bootstrapped for `patelvipulbhai97@gmail.com`; the generated temporary password was copied to the local Windows clipboard and must be rotated after first login.
- Live health checks pass through both direct API and same-origin web proxy. Public contact/support/RFQ/bulk/register/guest checkout writes still intentionally fail closed until real Cloudflare Turnstile keys are configured.
