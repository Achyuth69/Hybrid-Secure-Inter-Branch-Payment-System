# =============================================================
# Multi-stage Dockerfile
# Stage 1 (deps)     — install all workspace dependencies
# Stage 2 (build-fe) — build the React/Vite frontend
# Stage 3 (build-api)— compile the Express API server
# Stage 4 (runner)   — minimal production image (Node 24 slim)
# =============================================================

# ---- Stage 1: install dependencies -------------------------
FROM node:24-slim AS deps

# Install pnpm
RUN npm install -g pnpm@10 --ignore-scripts

WORKDIR /app

# Copy workspace manifests first for layer caching
COPY package.json pnpm-workspace.yaml .npmrc ./

# Copy lockfile if it exists (optional — allows install without frozen lockfile on first build)
COPY pnpm-lock.yaml* ./

COPY lib/db/package.json                        lib/db/package.json
COPY lib/api-spec/package.json                  lib/api-spec/package.json
COPY lib/api-zod/package.json                   lib/api-zod/package.json
COPY lib/api-client-react/package.json          lib/api-client-react/package.json
COPY artifacts/api-server/package.json          artifacts/api-server/package.json
COPY artifacts/payment-system/package.json      artifacts/payment-system/package.json
COPY artifacts/mockup-sandbox/package.json      artifacts/mockup-sandbox/package.json
COPY scripts/package.json                       scripts/package.json

# Install all dependencies (including devDeps needed for build)
# Use --no-frozen-lockfile as a fallback if no lockfile was committed
RUN pnpm install --prefer-frozen-lockfile || pnpm install


# ---- Stage 2: build frontend --------------------------------
FROM deps AS build-fe

WORKDIR /app

# Copy all source needed for the frontend build
COPY tsconfig.json tsconfig.base.json ./
COPY lib/ lib/
COPY artifacts/payment-system/ artifacts/payment-system/

# attached_assets contains static media referenced via @assets alias in vite.
# Create the dir so the build doesn't fail if the folder is excluded.
RUN mkdir -p attached_assets
COPY attached_assets/ attached_assets/

# Build args are passed as env vars for vite.config.ts
ARG PORT=21998
ARG BASE_PATH=/
ARG NODE_ENV=production

# REPL_ID="" ensures the Replit-only vite plugins are not loaded
ENV PORT=$PORT \
    BASE_PATH=$BASE_PATH \
    NODE_ENV=$NODE_ENV \
    REPL_ID=""

RUN pnpm --filter @workspace/payment-system run build
# Output: artifacts/payment-system/dist/public/


# ---- Stage 3: build API server ------------------------------
FROM deps AS build-api

WORKDIR /app

COPY tsconfig.json tsconfig.base.json ./
COPY lib/ lib/
COPY artifacts/api-server/ artifacts/api-server/

ARG NODE_ENV=production
ENV NODE_ENV=$NODE_ENV

RUN pnpm --filter @workspace/api-server run build
# Output: artifacts/api-server/dist/index.mjs


# ---- Stage 4: production runner ----------------------------
FROM node:24-slim AS runner

# Install nginx for reverse-proxying + serving static files
RUN apt-get update && apt-get install -y --no-install-recommends nginx && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy compiled API server bundle
COPY --from=build-api /app/artifacts/api-server/dist ./artifacts/api-server/dist

# Copy frontend static build
COPY --from=build-fe /app/artifacts/payment-system/dist/public ./public

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Copy startup script
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# Expose single public port (nginx)
EXPOSE 80

ENTRYPOINT ["/docker-entrypoint.sh"]
