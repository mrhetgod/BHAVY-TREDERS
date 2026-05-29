# Bugs And Fixes

## Resolved In This Production Pass

| Issue | Fix |
| --- | --- |
| Registration activated users with no email proof | Two-step hashed OTP verification before account/session creation |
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
| Quote-to-order conversion assigned raw Prisma JSON to checkout line items | Quote JSON is now validated and normalized before trusted quote checkout continues |
| API could not be deployed as a separate Vercel backend project | Added a Vercel API function entry and shared Nest bootstrap config for `apps/api` |
| Vercel API build omitted Nest CLI dev dependencies because `NODE_ENV=production` was set during install | API project install command now uses `npm ci --include=dev` |
| Prisma migrations could not reach Supabase direct database host from this IPv4-only environment | Used Supabase session pooler for `DIRECT_URL` while keeping transaction pooler for serverless runtime |
| Production catalog bootstrap hung with one inventory row missing after a duplicate long-running process | Stopped the duplicate/hung bootstrap process, repaired the missing inventory row, and verified every product has inventory |

## Deployment-Dependent Items

- Provider credentials are required to test real Brevo Email, Meta WhatsApp, and Turnstile behavior.
- Live API/Supabase are connected, but public write flows remain held until Cloudflare Turnstile site/secret keys are configured.
- GitHub upload is blocked until account device login is completed. Oversized catalog PDFs are excluded from the prepared upload snapshot because GitHub rejects files over 100 MB.
- Incomplete legacy customer addresses cannot be safely auto-filled and must be completed once in Profile.
- Card/UPI payment remains intentionally unavailable until a real verified gateway workflow is built.
- Prisma currently warns that `package.json#prisma` configuration will be removed in Prisma 7; it is non-blocking on the pinned Prisma 6 client and should be migrated during a future major upgrade.
