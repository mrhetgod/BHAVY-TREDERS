# Bugs And Fixes

## Resolved In This Production Pass

| Issue | Fix |
| --- | --- |
| Registration blocked on missing email provider setup | Turnstile-protected registration now creates the account/session directly and shows the one-time passkey immediately |
| No reusable addresses or immutable checkout destination | Saved address model/API/UI, inline checkout creation/same-as-billing selection, and order snapshots |
| Requests/orders could not durably track owner delivery | Transactional notification outbox with Email/WhatsApp delivery status, bounded automatic retry and admin retry |
| Support requests were stored as contact | Distinct `SUPPORT` lead type |
| Checkout accepted unverified price/quote assumptions and unsupported payment choices | Server price/stock rules, quote ownership enforcement and COD-only launch UI |
| Cancellation could leave stock incorrect | Idempotent stock-restoration marker and inventory history |
| Admin stock adjustment could partially write inventory/status/history records | Inventory adjustment, stock status, history and audit now commit atomically |
| API outage could write fake production success data | Removed `.demo-db` proxy fallback; return `503` |
| Fake ratings and fake transaction rows appeared operational | Removed ratings and preview order/invoice records; live/empty/error account/admin states |
| Anonymous testimonials and portal KPI cards were unverified public claims | Replaced them with factual sector/contact content and authenticated-access guidance |
| Post-login `next` parameter could navigate outside the site | Internal-path-only redirect validation |
| Public forms lacked configurable bot validation | Official Turnstile widget and server Siteverify action-bound validation |
| Authenticated request/order contact fields could be submitted as profile overrides | Server-owned identity and owned address selection now drive saved notification/order snapshots |
| Restock messages used an SMTP-only delivery path unsuitable for Render free hosting | Routed restock Email through the shared logged Brevo/SMTP provider service |
| Dormant admin module cards and generated payment IDs looked operational | Disabled unconnected admin routes, added a real protected customer directory, and relabeled the COD status screen with order references only |
| Same-as-billing checkout disabled the shipping select, so `shippingAddressId` was not submitted | Submit now falls back to the computed billing/shipping address selections before server checkout |
| Next proxy could collapse multiple upstream auth cookies | Proxy now copies response headers manually and appends every available `Set-Cookie` header |
| Catalog PDFs were still hardwired to bundled `/catalogs/*` links | Catalog links now resolve through the configured Supabase Storage base URL while keeping local dev fallback |
| Cookie-authenticated refresh/logout and optional-auth public writes lacked origin checking | Mutation origin guard now recognizes access/refresh cookies and covers those mutating endpoints in production |
| Vercel deployment showed platform `404: NOT_FOUND` | Uploaded the actual app code to the connected GitHub repo and set the Vercel project root to `apps/web` |
| Vercel ignored `admin/reports` during build | Anchored `.vercelignore` report/test patterns so source routes are not excluded |
| Product images could appear uneven or keep skeleton overlays on cached images | Product visuals now use consistent full-contain frames, cached-image completion detection, and fallback icons |
| FAQ and Return Policy pages could not submit admin-visible requests | Added support request forms with preserved `sourcePage` context |
| Admin Requests did not show all customer request types together | Requests now aggregates leads, bulk orders, notify-me requests, and delivery status |
| Proxy POST smoke requests could fail when clients sent `Expect` | The Next API proxy now strips `Expect` before forwarding upstream |
| Customer login relied only on email/password | Login now verifies email, mobile, password, stored passkey hash, active status, verification status, and cooldown state |
| New users had no second-factor-style recovery secret | Registration now generates a strong one-time passkey immediately and stores only its bcrypt hash |
| Forgot password could have been OTP-dependent or too weak | User forgot-password now uses email, mobile, passkey, and a strong new password; admin/staff roles are blocked |
| Lost passkeys had no safe recovery process | Added customer reset request plus admin approve/reject flow with one-time passkey regeneration |
| Auth failures lacked security event tracking | Added `SecurityLog` records for registration, login, recovery, lockout, and passkey reset events |
| Production Turnstile could be weakened by a missing/false required flag | API now treats production as Turnstile-required for protected routes and fails closed on missing server secret/token/invalid action |
| Protected web forms could submit even when production public Turnstile key was missing | Frontend now blocks protected submissions in production and shows a safe refresh-and-try-again message |
| Production auth readiness depended on manual memory | Added `npm run check:production-auth` and a step-by-step production auth deployment runbook |

## Deployment-Dependent Items

- Provider credentials are required to test real Brevo Email, Meta WhatsApp, Turnstile and Supabase behavior.
- Netlify project and public subdomain are reserved, but live deployment is intentionally held until Render/Supabase/Turnstile/catalog credentials are configured.
- GitHub upload is blocked until account device login is completed. Oversized catalog PDFs are excluded from the prepared upload snapshot because GitHub rejects files over 100 MB.
- Incomplete legacy customer addresses cannot be safely auto-filled and must be completed once in Profile.
- Card/UPI payment remains intentionally unavailable until a real verified gateway workflow is built.
- Prisma currently warns that `package.json#prisma` configuration will be removed in Prisma 7; it is non-blocking on the pinned Prisma 6 client and should be migrated during a future major upgrade.
