# Bhavy Traders System Architecture

## Stack

- Frontend: Next.js 16, TypeScript, Tailwind CSS v4, Framer Motion
- Backend: NestJS 11, TypeScript
- Database: PostgreSQL via Prisma
- Cache / queue-ready layer: Redis
- Storage-ready layer: S3 / Cloudinary via environment-driven adapters
- Payments-ready layer: Razorpay and Stripe credentials supported through env wiring

## Deployment Shape

```mermaid
flowchart LR
  Web["Next.js Web App"] --> Api["NestJS API"]
  Api --> Db["PostgreSQL"]
  Api --> Redis["Redis"]
  Api --> S3["S3 / Cloudinary"]
  Api --> Pay["Razorpay / Stripe"]
  Api --> Msg["Email / WhatsApp Provider"]
```

## Frontend Architecture

- `apps/web/src/app`: App Router pages for public marketing, catalog, blog, legal, login, and role portals.
- `apps/web/src/components`: Reusable UI, animation, forms, catalog cards, and page scaffolds.
- `apps/web/src/lib/site-data.ts`: Initial Bhavy Traders business seed for public-facing content derived from the company profile PDF.
- SEO surfaces: page metadata, `sitemap.ts`, and `robots.ts`.

## Backend Architecture

- `src/auth`: JWT login and refresh token issuance.
- `src/public`: Public catalog and lead intake endpoints.
- `src/quotes`: Quote creation and user quote history.
- `src/orders`: Order placement and invoice creation.
- `src/invoices`: Invoice listing and PDF generation.
- `src/admin`: Dashboard analytics for operations leadership.
- `src/prisma`: Shared Prisma client and schema access.
- `src/common`: Roles decorator, RBAC guards, and cross-cutting auth helpers.

## Data Model Highlights

- `User`: customers, permanent accounts, dealers, sales, admins, super admins.
- `Brand`, `Category`, `Product`, `Warehouse`, `InventoryItem`: core catalog and stock entities.
- `Lead`: contact, RFQ, bulk order, and distributor applications.
- `Quote`: quotation records with line items and approval metadata.
- `Order`: order execution with delivery details and payment state.
- `Invoice`: tax/proforma/challan capable invoice records.
- `AuditLog`: admin and sales activity traceability.

## Business Features Implemented in Code

- Premium multi-page enterprise public website
- Category and product detail architecture with MOQ, GST, warehouse, docs, and pricing bands
- RFQ / contact / bulk order / distributor lead capture form integration
- JWT auth and refresh token flow
- RBAC guard system
- Quote creation API
- Order creation API with automatic invoice generation
- Invoice PDF endpoint
- Admin dashboard analytics endpoint
- Seed data for brands, categories, products, warehouses, leads, quotes, orders, invoices, and users

## Extension Points Prepared

- Supplier management and reorder planning
- WhatsApp automation provider integration
- Tender workflow and institutional approval chains
- CMS pages, banners, and blog authoring
- Dealer territory dashboards and sales visit logs
- Payment webhooks and settlement reconciliation
