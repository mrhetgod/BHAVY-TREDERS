# Codex Work Log

## Product Image Audit - Target Brand Pass (2026-05-20 19:32)

Problem found: 3M, Scotch-Brite, Mystair, and Mrinmoyee products were sharing broad fallback images, which made many products look unrelated or duplicated.

Files changed/generated:
- `apps/web/src/lib/product-image-overrides.json`
- `apps/web/public/products/audited/*.webp`
- `product-image-audit-report.csv`
- `product-image-audit-summary.json`
- `.analysis/targeted-brand-audit/product-image-source-metadata.json`

Fix: downloaded or converted audited product images from official 3M/Scotch-Brite sources, Mrinmoyee official media/trusted listings, and the supplied Mystair catalog PDF, then mapped product slugs to local WebP paths.

Manual review still needed:
- `mrinmoyee-hand-dust-pan`: Exact Mrinmoyee hand dust pan image not found; existing image left for manual review.
- `mrinmoyee-hand-scrubber`: Exact Mrinmoyee hand scrubber image not found; existing image left for manual review.
- `mrinmoyee-mop-hanger`: Exact Mrinmoyee mop hanger image not found; existing image left for manual review.
- `mrinmoyee-toilet-brush`: Exact Mrinmoyee toilet brush image not found; existing image left for manual review.
- `mystair-cbt-30-ltrs-18-12`: Exact Mystair 30 L bucket trolley image not found in supplied catalog crop set; existing image left for manual review.
- `mystair-fbt-50-ltrs-25-2-bucket-trolley`: Exact Mystair 50 L bucket trolley image not found in supplied catalog crop set; existing image left for manual review.
- `mystair-fbt-75-ltrs-25-3-bucket-trolley`: Exact Mystair 75 L bucket trolley image not found in supplied catalog crop set; existing image left for manual review.
- `mystair-mwt-50-ltrs`: Exact Mystair 50 L wringer trolley image not found in supplied catalog crop set; existing image left for manual review.

Source URLs used for updated products:
- https://multimedia.3m.com/mws/media/1744204J/3m-red-buffer-pad-5100.jpg
- https://ambcohygiene.com/assets/images/6050-6850-7150-820w.jpeg
- https://ambcohygiene.com/assets/images/3200-820w.jpeg
- https://ambcohygiene.com/assets/images/3100-820w.jpeg
- https://www.syncros.co.uk/media/ctlbldf1/3m-nomad-modular-1.jpg?width=681&height=530&v=1db723a3c4a3f10
- https://multimedia.3m.com/mws/media/1169346J/3m-safety-walk-general-purpose-tape-100mm-x-18-2m-yellow.jpg
- https://multimedia.3m.com/mws/media/706747J/3m-tm-safety-walk-tm-medium-resilient-tread-300-series.jpg
- https://multimedia.3m.com/mws/media/706740J/3m-tm-safety-walk-tm-fine-resilient-tread-200-series.jpg
- https://multimedia.3m.com/mws/media/1395201J/safety-walk-slip-resistant-conformable-tapes-treads-510.jpg
- https://multimedia.3m.com/mws/media/403168J/3m-tm-photoluminescent-rolls-light.jpg
- https://thematking.com/business_industry/industrial/images/3M/disposable/oil-trap.jpg
- https://multimedia.3m.com/mws/media/968598J/clean-walk-mat-5830-showing-tabs-jpg.jpg
- https://multimedia.3m.com/mws/media/74421J/24-3m-tm-3-in-1-floor-cleaner-24h.jpg
- https://multimedia.3m.com/mws/media/2328496J/3m-sharpshooter-extra-strength-no-rinse-mark-remover-with-trigger-sprayers.jpg
- https://multimedia.3m.com/mws/media/2270137J/a-3m-easy-scrub-express-starter-kit-f-esx-startkit.jpg
- https://multimedia.3m.com/mws/media/76621J/3m-tm-stainless-steel-cleaner-and-polish-aerosol-21-oz.jpg
- https://multimedia.3m.com/mws/media/902622J/3m-tm-fasara-tm-glass-finishes-oslo-sh2emos.jpg
- https://multimedia.3m.com/mws/media/2670054J/cbt-bwf-pdp-main-image-option-10.jpg
- https://multimedia.3m.com/mws/media/2413677J/post-it-dry-erase-surface-def8x4-4-ft-x-2-66-yd-1-21-m-x-2-43-m.jpg
- https://multimedia.3m.com/mws/media/2285257J/3m-di-noc-fan-shape-product-sample-19-12-18-015-ka-k.jpg
- https://www.mrinmoyee.in/wp-content/uploads/2021/07/Round-Dust-Brush-600x600.jpg
- https://www.mrinmoyee.in/wp-content/uploads/2021/06/IMG_20210626_124649-600x600.jpg
- https://static1.industrybuying.com/products/cleaning/cleaning-accessories/CLE.CLE.57023403_1668366118343.webp
- https://www.mrinmoyee.in/wp-content/uploads/2021/06/IMG_20210626_132439-600x600.jpg
- https://www.mrinmoyee.in/wp-content/uploads/2021/06/IMG_20210629_135220-600x600.jpg
- https://www.mrinmoyee.in/wp-content/uploads/2021/07/DAY3_0006s_0000_DSC08973-ALL-600x600.jpg
- https://www.mrinmoyee.in/wp-content/uploads/2021/06/BIG-BRUSH_0002s_0000_DSC08695-600x600.jpg
- https://static1.industrybuying.com/products/cleaning/brooms-brushes-and-dust-pans/scrub-brushes/CLE.SCR.37023637_1668366164207.webp
- https://static1.industrybuying.com/products/cleaning/dust-mops-dusters-and-cleaning-pads/dust-mops-and-accessories/CLE.DUS.77023542_1668366148316.webp
- https://static1.industrybuying.com/products/cleaning/dust-mops-dusters-and-cleaning-pads/dust-mops-and-accessories/CLE.DUS.77023526_1668366144222.webp
- https://www.mrinmoyee.in/wp-content/uploads/2021/06/IMG_20210626_124719-600x600.jpg
- https://www.mrinmoyee.in/wp-content/uploads/2021/06/IMG_20210626_125718-600x600.jpg
- https://static1.industrybuying.com/products/cleaning/wet-mops-squeegees-and-buckets/wet-mops-and-accessories/CLE.WET.77023585_1674122886913.webp
- https://static1.industrybuying.com/products/cleaning/wet-mops-squeegees-and-buckets/wet-mops-and-accessories/CLE.WET.107023574_1674122882331.webp
- https://www.mrinmoyee.in/wp-content/uploads/2021/06/IMG_20210626_124507-600x600.jpg
- https://static1.industrybuying.com/products/cleaning/brooms-brushes-and-dust-pans/dust-pans/CLE.DUS.87024015_1668366237993.webp
- https://static1.industrybuying.com/products/cleaning/cleaning-accessories/CLE.CLE.107023450_1668366130864.webp
- https://multimedia.3m.com/mws/media/1969025J/scotch-brite-silver-sparks.jpg
- https://multimedia.3m.com/mws/media/772295J/scotch-brite-tm-medium-duty-scrub-sponge-74cc.jpg
- https://multimedia.3m.com/mws/media/2020378J/scotch-brite-scrub-pad-7-5-cm-x-10-cm.jpg
- https://multimedia.3m.com/mws/media/2076673J/scotch-brite-antibacterial-scrub-pad-7-5x10-cm-3-ea-pack.jpg
- https://multimedia.3m.com/mws/media/2371918J/scotch-brite-stainless-steel-scrubber-84-1-75-oz-52-ml-12-case.jpg
- https://multimedia.3m.com/mws/media/1666201J/is840100645.jpg
- https://multimedia.3m.com/mws/media/1762907J/ia840101900.jpg
- https://multimedia.3m.com/mws/media/982831J/scotch-brite-scrub-net-sponge.jpg
- https://multimedia.3m.com/mws/media/1964877J/scotch-brite-ia840102593-id840122900-id840122884-spongewipelarg.jpg
- https://multimedia.3m.com/mws/media/2020424J/scotch-brite-microfiber-bathroom-wipe-30-cm-x-32-cm.jpg
- https://multimedia.3m.com/mws/media/2020422J/scotch-brite-microfiber-kitchen-wipe-31-cm-x-29-cm.jpg
- https://multimedia.3m.com/mws/media/2020421J/scotch-brite-microfiber-multi-purpose-wipe-29-2-cm-x-29-2-cm.jpg
- https://multimedia.3m.com/mws/media/2020425J/scotch-brite-microfiber-polishing-wipe-25-cm-x-25-cm.jpg
- https://multimedia.3m.com/mws/media/2020419J/scotch-brite-microfiber-scrubby-kitchen-wipe-30-cm-x-36-cm.jpg
- https://multimedia.3m.com/mws/media/1768895J/ia840102221-fcc-1.jpg
- https://multimedia.3m.com/mws/media/2350959J/scotch-brite-premium-kitchen-towel.jpg
- https://multimedia.3m.com/mws/media/1958882J/scotch-brite-streak-free-squeegee-sqp-4-4-1.jpg
- https://multimedia.3m.com/mws/media/1568267J/scotch-brite-aloe-vera-coated-gloves-medium-green.jpg
- https://multimedia.3m.com/mws/media/2076671J/scotch-brite-heavy-duty-gloves-medium.jpg
- https://multimedia.3m.com/mws/media/2096647J/scotch-brite-kitchen-gloves-medium.jpg
- https://multimedia.3m.com/mws/media/2076691J/scotch-brite-dishwand-scrubber.jpg
- https://multimedia.3m.com/mws/media/2076665J/scotch-brite-household-scrubber-brush.jpg
- https://multimedia.3m.com/mws/media/2350958J/scotch-brite-handy-scrubber-brush.jpg
- https://multimedia.3m.com/mws/media/2020271J/scotch-brite-kitchen-sink-brush.jpg
- https://multimedia.3m.com/mws/media/2020267J/scotch-brite-bottle-cleaning-brush.jpg
- https://multimedia.3m.com/mws/media/926375J/lint.jpg
- https://multimedia.3m.com/mws/media/2076662J/scotch-brite-broom-product-out-of-pack-image.jpg
- https://multimedia.3m.com/mws/media/2355930J/scotch-brite-supreme-spin-bucket-mop-1-ea-pack.jpg
- https://multimedia.3m.com/mws/media/2076668J/scotch-brite-flat-mop.jpg
- https://multimedia.3m.com/mws/media/2076667J/scotch-brite-footlock-mop.jpg
- https://multimedia.3m.com/mws/media/1768902J/is840100686-microfiber-stripmop-product-1.jpg
- https://multimedia.3m.com/mws/media/2350948J/scotch-brite-handled-cotton-mop.jpg
- https://multimedia.3m.com/mws/media/2350947J/scotch-brite-butterfly-mop.jpg
- https://multimedia.3m.com/mws/media/2096645J/scotch-brite-twin-bucket-spin-mop.jpg
- https://multimedia.3m.com/mws/media/2350951J/scotch-brite-jumper-spin-mop-with-one-round-and-one-flat-refill.jpg
- https://multimedia.3m.com/mws/media/2350944J/scotch-brite-bathroom-squeegee-wiper.jpg
- https://multimedia.3m.com/mws/media/2350950J/scotch-brite-tough-scrubber-brush.jpg
- https://multimedia.3m.com/mws/media/2350949J/scotch-brite-bathroom-scrubber-brush.jpg
- https://multimedia.3m.com/mws/media/2350971J/scotch-brite-premium-toilet-brush.jpg
- https://multimedia.3m.com/mws/media/2076688J/scotch-brite-toilet-brush-double-hockey.jpg
- https://multimedia.3m.com/mws/media/2357779J/scotch-brite-toilet-brush-with-round-holder-1-ea-pack.jpg
- https://multimedia.3m.com/mws/media/2076687J/scotch-brite-toilet-brush-single-hockey.jpg
- /catalogs/product-catalog-mystair-6.pdf

## 2026-05-20 Product Image QA Follow-Up

- Found: Target-brand product images loaded, but many generated audited WebP files had too much white margin, causing tiny-looking products on detail pages. Several SVG brand logos also had no explicit intrinsic width/height, so brand hero logo areas could appear blank at first paint.
- Changed: Normalized 200 generated files under `apps/web/public/products/audited/` by trimming empty whitespace and re-padding to clean square WebP assets. Added SVG dimensions to Aspen Clean, Godrej Aer, HIT, Mystair, Mrinmoyee, Reckitt, Roots, Scotch-Brite, and Walker brand SVGs. Marked above-the-fold brand/detail logos as priority in `apps/web/src/app/brands/[slug]/page.jsx` and `apps/web/src/app/products/[slug]/page.jsx`.
- Changed: Updated `product-image-audit-summary.json` with the normalized image count and latest timestamp.
- Verification: Rebuilt the catalog export, checked all 560 products for local image paths, and found 0 missing image paths and 0 broken image paths. Duplicate review warnings remain at 9, mainly valid/uncertain shared product-line images for Mystair plus existing Walker/Roots/Godrej groups needing future exact-image review.
- Verification: Ran `npm run lint` successfully. Browser-tested 3M, Scotch-Brite, Mystair, Mrinmoyee, Real, Galileo Associates brand pages plus Mystair and Scotch-Brite product detail pages; visible images loaded and browser console showed no errors.
- Visual QA screenshots: `apps/web/.visual-checks/brand-scotch-brite-image-check.png`, `apps/web/.visual-checks/brand-mystair-logo-check.png`, `apps/web/.visual-checks/product-mystair-dt-500-image-check.png`.

## 2026-05-20 Guest Cart, Variant Selection, and Checkout Flow

- Product detail page changes: Updated `apps/web/src/components/product-purchase-panel.jsx` so product variants normalize and display size/ML/LTR/pack and fragrance selectors where available. Single-option products remain auto-selected, quantity is validated, and Add to Cart no longer requires login.
- Variant/fragrance/size handling changes: Extended `apps/web/src/lib/product-variants.js` and `apps/web/src/lib/product-pricing.js` to preserve `fragrance`, `size`, `ltr`, `unit`, SKU, price, and stock metadata from existing product data. Cart variant labels now keep same-size/different-fragrance items distinct.
- Cart guest mode changes: Updated `apps/web/src/lib/customer-store.js` to use persistent `localStorage` guest cart data when no user session exists. Same product plus same selected size/fragrance increments quantity; different size or fragrance creates a separate line. Updated `apps/web/src/components/cart-client.jsx` to remove the login gate, show selected fragrance/size/SKU/pack details, and support guest quantity increase/decrease/remove.
- Checkout guest mode changes: Updated `apps/web/src/components/checkout-client.jsx` to allow guest checkout, require core shipping/customer fields, show cart variant details in the order summary, and send full variant data in line items. Added `POST /orders/guest` support through `apps/api/src/orders/orders.controller.ts` and `apps/api/src/orders/orders.service.ts`.
- Admin/order/request panel changes: Added `apps/web/src/components/admin-orders-client.jsx` and updated `apps/web/src/app/admin/orders/page.jsx` so order rows can show product variant details, including fragrance, size, and quantity. Order `lineItems` now persist variant metadata in the existing JSON field; no database migration was required.
- API/database changes: Extended `apps/api/src/orders/dto/create-order.dto.ts` and `apps/api/src/account/dto/cart-item.dto.ts` with safe optional variant fields. Existing products/orders without variants remain compatible.
- Related smoke-test repair: Restored the homepage H1 expected by e2e smoke tests in `apps/web/src/app/page.jsx` and made the brand product section heading unique in `apps/web/src/app/brands/[slug]/page.jsx`.
- Tests run: `npm run lint` passed. `npm run build` passed. `npm test` passed, including API unit tests, API e2e, and 6 Playwright web smoke tests.
- Remaining manual review items: Payment/account-specific business rules were not added because the current checkout flow is invoice/order based. A live admin login should be used to spot-check newly created guest orders against production API data.

## 2026-05-20 Requested Brand Product Image Replacement

- Product detail page/image changes: Replaced catalog-crop/PDF-crop image mappings for all requested brands: TASKI, Diversey, Unger, Real, Gala, Dabur, and Galileo Associates. Product pages now resolve through local product image paths instead of cropped catalog blocks for these brands.
- Image sourcing changes: Downloaded non-catalog product/range images using product name, brand name, and available size/range context. Used official/retailer product media where exact product media was available, and representative official product/range media for broad range items.
- Files changed: Updated `apps/web/src/lib/product-image-overrides.json`; added downloaded assets under `apps/web/public/products/downloaded/`; added image-application helpers and reports under `.analysis/brand-product-image-pass/`.
- Coverage result: Audited 238 requested-brand products: TASKI 81, Diversey 12, Unger 29, Real 2, Gala 67, Dabur 37, Galileo Associates 10. Result: 0 catalog-crop/PDF-crop image paths and 0 missing local image files for these brands.
- API/database changes: None. This pass only updated product image assets and product image override mappings.
- Tests run: `npm run lint` passed. `npm run build` passed. `npm test` passed, including API unit tests, API e2e, and 6 Playwright web smoke tests.
- Remaining manual review items: A few broad range products intentionally share representative product/range images when no exact single-product official image was available.

## 2026-05-21 Docker, Backend, Database, and API Wiring Check

- Docker/database changes: Updated `docker-compose.yml` so the API, seed job, and web container use Docker service names instead of host-local `localhost` for container networking. API/seed now use `postgres:5432` and `redis:6379`; the web container now uses `API_INTERNAL_URL=http://api:4000/api/v1` for server-side proxy calls.
- Health checks added: Added API healthcheck against `/api/v1/public/health` and web healthcheck against `/`, then changed the web service to wait for a healthy API instead of only a started API container.
- Live check script: Added `.analysis/check-live-system.mjs` to verify database-backed API health, public catalog APIs, lead creation, guest checkout, customer registration/cart/account APIs, admin login/dashboard/orders, and invoices. It writes timestamped reports under `reports/live-system-check-*.json`.
- Current machine blocker: Docker Desktop launches, but the Docker Linux engine is not usable. `docker version` returns a Docker API 500 for `dockerDesktopLinuxEngine`, and `wsl -l -v` reports no installed WSL distributions. Because of that, `docker compose up` cannot start Postgres/API/web containers on this machine yet.
- Live API result: `localhost:5432` and `localhost:4000` are not listening, so the live API probe failed all backend/API checks with connection failures. Report created at `reports/live-system-check-2026-05-21T08-08-53-480Z.json`.
- Static checks run: `docker compose config` passed and confirms container DATABASE_URL/REDIS_URL/API_INTERNAL_URL are wired to Docker services. `npm run lint` passed. `npm run build` passed. `npm test` passed, including API unit tests, API e2e, and 6 Playwright web smoke tests.
- Remaining manual review items: Install/enable WSL2 with a Linux distribution and restart Docker Desktop, then run `docker compose up --build -d`, `docker compose --profile seed run --rm seed`, and `node .analysis/check-live-system.mjs` to complete the live Docker database/API/admin/user verification.

## 2026-05-21 Docker Repair Attempt and Post-Reboot Live Checklist

- Docker/WSL repair attempt: Ran `wsl --install --no-distribution`. Windows reported the operation succeeded, but the change will not be effective until the system is rebooted. Current state still reports WSL optional components/Virtual Machine Platform unavailable and no installed WSL distributions.
- Current Docker state: Docker Desktop processes are running, but `docker version` and `docker compose ps` still return Docker API 500 errors from `dockerDesktopLinuxEngine`. Postgres `5432` and API `4000` are not listening, so live Docker database/API verification remains blocked until reboot.
- Prepared continuation script: Added `scripts/start-docker-live-check.ps1`. After reboot and Docker Desktop startup, this script checks Docker, starts Compose, waits for API health, seeds the Docker database, checks Docker database table counts, runs `.analysis/check-live-system.mjs`, then runs `npm run lint`, `npm run build`, and `npm test`.
- Port note: Port `3000` is currently occupied by a local Node process. The continuation script will fail clearly if a required port is busy; it can be run with `-StopPort3000Process` if the old local web process needs to be stopped for Docker web to bind port `3000`.
- Remaining required step before live setup: Reboot Windows, open Docker Desktop, then run `powershell -ExecutionPolicy Bypass -File scripts/start-docker-live-check.ps1 -StopPort3000Process` from the project root.

## 2026-05-21 Full Script Run Attempt

- Ran `powershell -ExecutionPolicy Bypass -File scripts/start-docker-live-check.ps1 -StopPort3000Process`.
- Result: The script stopped the old local Node process on port `3000`, but Docker Compose could not start or inspect containers because Docker Desktop Linux engine still returns Docker API 500 errors.
- Current blocker remains: WSL/Virtual Machine Platform changes require a Windows reboot before Docker can use the Linux engine. `wsl --status` still reports WSL1/WSL2 unsupported in the current machine configuration, and Docker still fails on `dockerDesktopLinuxEngine`.
- Script improvement: Updated `scripts/start-docker-live-check.ps1` so future runs fail immediately on native command failures like `docker version`, instead of continuing into noisy Compose errors.
- Next required action: Reboot Windows, start Docker Desktop, then rerun `powershell -ExecutionPolicy Bypass -File scripts/start-docker-live-check.ps1 -StopPort3000Process`.

## 2026-05-21 Blocker Repair Follow-Up

- Tried non-reboot Docker/WSL recovery: `docker desktop restart`, `wsl --update`, and `wsl --shutdown`. The commands could not recover Docker because Windows still reports WSL/Virtual Machine Platform as unavailable in the current boot session.
- A Windows UAC prompt is currently open with title `Microsoft is requesting your permission`. This is the elevation prompt required to complete the WSL/Virtual Machine Platform repair. Codex cannot click Windows UAC/secure-desktop prompts from the terminal.
- Required user action: Click `Yes` on the UAC prompt, then reboot Windows. After reboot, run `powershell -ExecutionPolicy Bypass -File scripts/start-docker-live-check.ps1 -StopPort3000Process` to continue Docker database/API/admin/user verification.

## 2026-05-21 Docker Login Follow-Up

- User reported Docker was opened/logged in through Edge. Rechecked local Docker from terminal.
- Result: Docker Desktop is running, but `docker version` still returns Docker API 500 from `dockerDesktopLinuxEngine`, and `docker desktop status` reports the engine as stopped.
- WSL status now reports WSL is not installed. Ran `wsl --install --no-distribution` again; Windows reported success but again requires reboot before changes take effect.
- Current hard blocker: Windows reboot is required before Docker can start the Linux engine and before Docker Compose can run Postgres/API/web containers.

## 2026-05-21 Admin Repair Command Prepared

- Rechecked Docker after user opened/logged into Docker in Edge: Docker Desktop is running but the Linux engine still reports Docker API 500 and stopped status.
- Rechecked WSL: WSL reports WSL1 optional component unavailable and WSL2 unable to start because virtualization/Virtual Machine Platform is not active for the current Windows session.
- Created `RUN_AS_ADMIN_REPAIR_DOCKER.cmd` in the project root and `scripts/repair-wsl-docker-admin.ps1` to enable `Microsoft-Windows-Subsystem-Linux`, enable `VirtualMachinePlatform`, set WSL default version to 2, set `hypervisorlaunchtype auto`, and write a repair log under `reports/`.
- Attempted elevated launch from terminal, but no admin repair log was produced, which means the elevated prompt did not run the repair script. Running the repair script non-elevated confirms `DISM Error 740` and `bcdedit Access is denied`.
- Opened File Explorer with `RUN_AS_ADMIN_REPAIR_DOCKER.cmd` selected. Required user action is to right-click it, choose `Run as administrator`, approve UAC, let it finish, then reboot Windows.

## 2026-05-21 Docker Live System Completion

- Docker/database result: After the system restart, Docker Desktop Linux engine started successfully. `docker compose` is running Postgres, Redis, API, and web containers, all healthy on ports `5432`, `6379`, `4000`, and `3000`.
- Docker image fixes: Updated `apps/api/Dockerfile` so the API starts from `dist/src/main.js`, includes OpenSSL/CA certificates for Prisma, and copies shared catalog data needed by the seed job. Updated `.dockerignore` to keep report/log folders out of Docker build context.
- Seed/data fixes: Fixed Docker seed loading by making shared catalog imports relative where needed, removing web-only utility package requirements from shared helpers, filtering category seed data to backend schema fields, and falling back to the primary warehouse when catalog products reference a warehouse label not present in the backend seed list.
- Script fixes: Updated `scripts/start-docker-live-check.ps1` so Compose starts detached reliably and Docker database counts run through a safe SQL pipeline. Script syntax check passed.
- Docker database counts verified: users `5`, products `560`, brands `28`, categories `11`, orders `1`, invoices `1`, leads `1`.
- Live API/user/admin verification: `.analysis/check-live-system.mjs` passed health/database, public overview/categories/brands/products/product detail, lead creation, guest checkout order creation, customer registration/login/profile/cart, admin login/dashboard/orders, and admin invoices. Report: `reports/live-system-check-2026-05-21T11-24-44-004Z.json`.
- User-side/admin-side status: Web returned HTTP `200` on `http://localhost:3000`; API health returned `{"status":"ok","database":"up"}` on `http://localhost:4000/api/v1/public/health`.
- Tests run: `npm run lint` passed. `npm run build` passed after generating 659 static pages. `npm test` passed: API unit tests `7/7`, API e2e `1/1`, and Playwright web e2e `6/6` across desktop/mobile smoke tests.
- Remaining manual review items: Production deployment credentials, final domain/DNS, real payment gateway rules, and live admin visual spot-check should be reviewed before public launch. The local Docker/live backend flow itself is no longer blocked.
