# BHAVY TRADERS Enterprise Testing Strategy

## Objective

This platform is intended for real Bhavy Traders operations: public catalog discovery, B2B bulk orders, retail ordering, quotation workflows, GST invoices, dealer management, admin controls, and payment-linked commerce. Testing must prove business correctness, security posture, and launch readiness before production deployment.

## Test Environments

| Environment | Purpose | Data | Entry Criteria | Exit Criteria |
| --- | --- | --- | --- | --- |
| Local Development | Daily feature work, unit testing, UI verification | Seeded sample catalog + local env | Buildable branch | Lint, unit tests, smoke checks pass |
| Docker Integration | API + web + Postgres + Redis compatibility | Local seeded business dataset | Docker images build | Migrations, seed, API smoke, UI smoke pass |
| Staging | Production-like UAT, payment sandbox, email sandbox | Sanitized business data | CI deploy complete | UAT sign-off, security checks, performance thresholds pass |
| Production Dry Run | Deployment rehearsal with exact infra steps | Fresh database snapshot restore | Release candidate approved | Rollback, backup, monitoring, alerting verified |

## 1. Functional Testing

### Public Website

- Verify home page loads hero, brand strip, categories, industries, CTAs, and no console errors.
- Verify About, Products, Category, Product Detail, Brands, Industries, Clients, Blog, FAQ, Safety Training, Certifications, Careers, Become Distributor, Contact, Support, Terms, Privacy, and Returns pages resolve with correct metadata and internal links.
- Verify product search, brand filter, category filter, and tag-backed discovery return the expected SKUs.
- Verify catalog and brochure downloads open the exact uploaded PDFs for Godrej, Gebi, Go Green, and Park Avenue/KS.
- Verify contact, RFQ, bulk order, distributor, and career forms validate inputs, submit successfully, and store the correct lead type.

### Authentication

- Validate login success, invalid-password rejection, inactive-account rejection, refresh-token rotation, logout invalidation, and concurrent-session handling.
- Keep passkey registration/login and forgot-password flows in the release gate.
- Confirm brute-force throttling on login and refresh endpoints.

### Customer Workflows

- Validate profile updates, GST records, address handling, wishlist/cart persistence, repeat ordering, invoice downloads, and notification visibility once those modules are connected to live APIs.
- Confirm dashboard data is role-scoped and that permanent customers see contract-account signals only for their own account.

### Cart, Checkout, and Orders

- Verify add/remove/update quantity logic, MOQ enforcement, tier pricing, dealer pricing, GST totals, delivery charges, coupon validation, and order-note persistence.
- Validate payment-success, payment-failure, timeout, and retry flows with Razorpay and Stripe sandbox credentials before go-live.
- Validate invoice generation, delivery challan generation, complaint submission, and return request flows.

### Admin and Operations

- Verify CRUD operations for products, categories, brands, inventory, users, dealers, and CMS content.
- Validate quotation creation, approval, conversion to order, and invoice numbering sequence.
- Verify audit log creation for privileged actions and lead/order/quote lifecycle updates.

## 2. Role-Based Access Testing

| Role | Positive Access | Must Be Blocked From |
| --- | --- | --- |
| Guest | Public pages, product browsing, inquiry submission | Orders, quotes, admin, dealer pricing |
| Registered Customer | Profile, orders, invoices, quotes | Admin modules, dealer-only pricing |
| Permanent Customer | Repeat ordering, credit status, account manager visibility | Other customer data, admin actions |
| Dealer / Distributor | Dealer pricing, territory programs, assigned leads | Super-admin finance and permissions |
| Sales Executive | Lead routing, quote creation, account follow-up | Global settings, full staff control |
| Admin | Catalog, inventory, quotations, staff, reports | Super-admin-only policy controls |
| Super Admin | Full platform control | No functional restriction beyond auditability |

### Access Test Cases

- Direct URL access to protected pages without login returns an auth failure or redirect.
- JWT tampering, missing token, expired token, and role escalation attempts are rejected.
- Hidden admin routes are still protected server-side even if manually called.
- Dealer, customer, and sales users cannot access each other's privileged API operations.

## 3. Payment Testing

- Run Razorpay test card and UPI flows for success, failure, timeout, cancellation, and webhook-delayed confirmation.
- Run Stripe payment success, 3DS challenge, failure, timeout, duplicate submit, and refund scenarios.
- Verify order state, payment state, invoice generation, and audit log updates stay consistent in every branch.
- Verify duplicate payment events cannot create duplicate invoices or duplicate paid orders.
- Verify partial refund and full refund events reconcile to order and invoice state.

## 4. Security Testing

### Automated and Manual Checks

- Run `npm audit` for both applications and triage only runtime-significant issues.
- Run OWASP ZAP against staging public routes and authenticated admin routes.
- Run Burp Suite manual testing for price tampering, checkout abuse, invoice URL tampering, file-upload abuse, and missing authorization.
- Validate SQL injection protection through Prisma-backed parameterized queries.
- Validate XSS resistance on all form inputs, product/catalog content, and any future CMS-rich-text fields.
- Validate CORS allowlist behavior, Helmet headers, request body limits, and auth throttling.
- Validate JWT refresh flow, replay prevention, and brute-force resistance.

### Security Exit Criteria

- No critical or high severity findings remain open.
- Admin routes require both authentication and role authorization.
- No sensitive secrets are exposed in frontend bundles or logs.
- Payment webhooks verify authenticity before mutating order state.

## 5. Performance Testing

- Lighthouse target: Performance >= 85, Accessibility >= 90, Best Practices >= 90, SEO >= 90 on the public home page, products page, and brand page.
- API target: p95 under 800 ms for public catalog endpoints under moderate load.
- Generate k6 load from [`tests/load/public-catalog.js`](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/tests/load/public-catalog.js).
- Run high-volume catalog-search and quote-submission scenarios against staging with realistic concurrency.
- Measure build output size, image payloads, and first-load JS budget before release.

## 6. Database Testing

- Validate Prisma migration deployment on empty DB, existing DB, and rollback rehearsal.
- Validate seed consistency and catalog import integrity for products, brands, tags, warehouses, and documents.
- Validate invoice number uniqueness and sequence under parallel order creation.
- Validate quote-to-order-to-invoice consistency inside transactional paths.
- Restore a backup into staging and verify order, lead, and invoice data matches expected counts.

## 7. Responsive and Cross-Browser Testing

- Desktop: Chrome, Edge, Firefox on Windows; Chrome and Safari on macOS.
- Tablet: iPad Safari, Android Chrome tablet viewport.
- Mobile: Android Chrome and iPhone Safari.
- Validate navigation, forms, CTAs, sliders, animations, brand logos, product cards, and sticky sections on all target breakpoints.

## 8. SEO Testing

- Verify metadata, canonical URLs, sitemap, robots.txt, semantic headings, schema opportunities, image alt text, and crawlable internal linking.
- Validate brand pages, category pages, product pages, and blogs use distinct titles and descriptions.
- Confirm downloadable catalog pages do not create broken links or index traps.

## 9. Email, WhatsApp, and Notification Testing

- Verify SMTP sandbox delivery for RFQ acknowledgements, order confirmations, invoice emails, and support notifications.
- Verify WhatsApp sandbox or provider test templates for quotation, delivery, and reminder messages.
- Validate retry behavior and dead-letter/error logging for failed notifications.

## 10. UAT Business Simulation

- Simulate hotel procurement recurring order flow.
- Simulate hospital RFQ, quote approval, PO attachment, and GST invoice flow.
- Simulate dealer onboarding, territory mapping, and dealer pricing visibility.
- Simulate sales executive lead assignment, quote generation, and follow-up conversion.
- Simulate admin stock correction, low-inventory review, and reorder planning.

## 11. Deployment Testing

- Dry run Docker deployment from a clean machine.
- Validate SSL, domain routing, CDN/static caching, backup schedule, and log aggregation in staging.
- Validate cron or scheduler jobs for reminders, stock alerts, and payment reconciliation when those jobs are attached.
- Validate Sentry/monitoring signal capture before production cutover.

## 12. Final QA Release Checklist

- No broken links.
- No browser console errors on key public and admin pages.
- No failing API smoke tests.
- No critical or high severity security findings.
- No payment or invoice reconciliation defects.
- No mobile layout breakages on public, checkout, or admin pages.
- Backup restore tested.
- Monitoring, alerts, and rollback runbook approved.

## Automated Coverage Added In This Repository

- API unit coverage for auth, public lead intake, and order/invoice generation.
- API e2e smoke coverage for public overview routing.
- Playwright smoke coverage for home, brand, product, contact, support, and RFQ submission flows.
- k6 starter load script for public catalog throughput verification.

## Commands

```bash
npm run lint:web
npm run lint:api
npm run test:api
npm run test:api:e2e
npm run test:web:e2e
docker compose up --build -d
docker compose --profile seed up seed
```
