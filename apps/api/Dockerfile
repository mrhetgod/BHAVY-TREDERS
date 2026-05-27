FROM node:22-bookworm-slim AS deps

WORKDIR /workspace/apps/api

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

COPY apps/api/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm config set fetch-retries 5 \
    && npm config set fetch-retry-mintimeout 20000 \
    && npm config set fetch-retry-maxtimeout 120000 \
    && npm config set fetch-timeout 300000 \
    && npm ci --no-audit --no-fund --loglevel=notice

FROM node:22-bookworm-slim AS builder

WORKDIR /workspace

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

COPY --from=deps /workspace/apps/api/node_modules ./apps/api/node_modules
COPY apps/api ./apps/api
COPY apps/web/src/lib ./apps/web/src/lib

RUN cd apps/api && ./node_modules/.bin/prisma generate && npm run build:docker

FROM node:22-bookworm-slim AS runner

WORKDIR /workspace/apps/api

ENV NODE_ENV=production
ENV PORT=4000

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

COPY --from=builder /workspace/apps/api/package*.json ./
COPY --from=builder /workspace/apps/api/node_modules ./node_modules
COPY --from=builder /workspace/apps/api/dist ./dist
COPY --from=builder /workspace/apps/api/prisma ./prisma
COPY --from=builder /workspace/apps/web/src/lib ../web/src/lib

EXPOSE 4000

CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/src/main.js"]
