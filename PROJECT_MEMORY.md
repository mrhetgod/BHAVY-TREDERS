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
- Orders, bulk orders, RFQs, and inquiries must save to the database and appear in the appropriate admin dashboard. Admin email/WhatsApp delivery for these business submissions is disabled by default (`ADMIN_OUTBOUND_NOTIFICATIONS_ENABLED=false`), so the admin panel is the source of truth.
- Users can update mobile and addresses, including inline checkout address creation and same-as-billing selection, but identity/email/role/order totals remain protected fields.

## Security Decisions

- Verified email OTP is required for new registration; passwords and OTPs are hashed.
- Production registration cannot complete unless OTP email delivery is configured (`EMAIL_PROVIDER`, `EMAIL_FROM`, and `BREVO_API_KEY` or SMTP credentials). Business order/RFQ/inquiry email sending is separate and remains disabled by default.
- Customer accounts now have a custom generated security passkey. The raw passkey is shown only once after OTP verification or first legacy passkey setup; only a bcrypt hash is stored.
- Login checks registered email, mobile number, password, passkey when a passkey exists, active account status, lockout state, and email verification. Error messages stay generic.
- User forgot-password does not use OTP and is customer-role-only. It requires email, mobile, saved passkey, and a strong new password; admin/staff password recovery is blocked from this route.
- Lost passkeys are not recoverable. Customers submit a passkey reset request and admins approve/reject it from `/admin/security`; approval generates a new one-time passkey and invalidates the old one.
- Security events are written to `SecurityLog`: registration, login success/failure/lock, password recovery attempts, password reset success, and passkey reset actions.
- Protected writes use server-side authentication/ownership checks and production origin validation.
- Official Brevo HTTPS email and Meta WhatsApp Cloud API only; no unofficial WhatsApp automation.
- Official Cloudflare Turnstile is implemented for public writes and guest checkout when enabled.
- Production Turnstile is enforced fail-closed by the API regardless of `PUBLIC_FORM_PROTECTION_REQUIRED`; missing production server secret, missing token, invalid token, or action mismatch rejects protected submissions with a safe generic error.
- The web Turnstile widget blocks protected form submission in production when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is missing or no token has been completed.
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
- Admin requests are separated by workflow: `/admin/orders` for confirmed checkout orders, `/admin/bulk-orders` for stock-independent bulk requests, `/admin/request-quotes` for RFQ records, and `/admin/inquiries` for contact/support/FAQ/return/distributor inquiries.
- Dedicated `/admin/bulk-orders` remains the status-management screen for approving, processing, completing, or rejecting bulk requests.
