# Bhavy Traders Platform

Enterprise-grade B2B + B2C platform for Bhavy Traders, built from the provided company profile and structured for real industrial cleaning, hygiene, and institutional supply workflows.

## Monorepo Layout

- `apps/web`: Next.js public site and role portal experience
- `apps/api`: NestJS API, Prisma schema, seed data, and business endpoints
- `docs`: architecture, deployment, permissions, SEO, and user-flow documentation

## Run the Project

```bash
npm --prefix apps/api run prisma:generate
npm --prefix apps/api run start:dev
npm --prefix apps/web run dev
```

## Docker Runtime

```bash
docker compose up --build -d postgres redis api web
docker compose --profile seed up seed
```

- Docker Desktop must have a healthy Linux engine available.
- On this machine, Docker Desktop was installed but WSL distributions were not present, so the container smoke could not be completed end-to-end in-session.

## Local Demo Data

The bundled seed is destructive demo data and is disabled unless `ALLOW_DEMO_SEED=true` is explicitly supplied against an expendable local database. Never run it against production. Create real administrator credentials privately during deployment.

## Production Bootstrap

After production migrations, use the non-destructive catalog bootstrap for real catalog/master data and the one-time admin bootstrap for the first private administrator:

```bash
npm --prefix apps/api run prisma:bootstrap-catalog
ADMIN_BOOTSTRAP_EMAIL=owner@example.com ADMIN_BOOTSTRAP_PASSWORD='Use-a-new-strong-password-123!' npm --prefix apps/api run prisma:bootstrap-admin
```

Remove bootstrap secrets after use. Do not run the demo seed against production.

## Verification Completed

- `apps/web`: production build passed
- `apps/web`: lint passed
- `apps/web`: Playwright smoke suite passed on Chromium + mobile Chrome
- `apps/api`: production build passed
- `apps/api`: lint passed
- `apps/api`: Jest unit suite passed
- `apps/api`: Jest e2e smoke suite passed

## Added for This Delivery

- Real product and brand expansion from the supplied Godrej, Gebi, Go Green, and Park Avenue/KS catalogs
- Brand logos, dedicated brand pages, tags, and downloadable catalog links
- Real Bhavy Traders contact and support details across public pages
- Dockerfiles, docker-compose runtime, VS Code workspace recommendations, and CI workflow
- Enterprise testing strategy document and smoke automation for API and UI

## Important Note

The codebase is production-oriented and deployable, but live rollout still requires real infrastructure configuration: PostgreSQL, object storage for large catalog documents, Email/WhatsApp provider credentials, hosting account access, and production administrator bootstrap. Public checkout launches with Cash on Delivery only until an online gateway is integrated and verified.

## Production Deployment Assets

- Free-subdomain deployment guide: [DEPLOYMENT.md](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/DEPLOYMENT.md)
- Communication/profile system: [COMMUNICATION_PROFILE_SYSTEM.md](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/COMMUNICATION_PROFILE_SYSTEM.md)
- Legacy VPS deployment reference: [docs/deployment.md](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/docs/deployment.md)
- Operations runbook: [docs/operations-runbook.md](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/docs/operations-runbook.md)
- Production env template: [.env.production.example](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/.env.production.example)
- PM2 config: [deploy/pm2/ecosystem.config.cjs](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/deploy/pm2/ecosystem.config.cjs)
- Nginx config: [deploy/nginx/bhavytreders.conf](/C:/Users/patel/OneDrive/Desktop/bhavya%20treders/deploy/nginx/bhavytreders.conf)
