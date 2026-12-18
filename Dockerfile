# syntax=docker/dockerfile:1

# Builds the server and client from the current source for the E2E suite
FROM node:24.20.0-alpine AS source-builder

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY tsconfig.json tsconfig.src.json tsconfig.view.json tsconfig.e2e.json vite.config.ts ./
COPY src ./src
COPY view ./view

RUN npx vite build --emptyOutDir true \
    && npx esbuild src/main.ts \
        --bundle \
        --platform=node \
        --format=esm \
        --target=node24.20 \
        --external:bufferutil \
        --external:utf-8-validate \
        --banner:js="import{createRequire as __createRequire}from'module';const require=__createRequire(import.meta.url);" \
        --outfile=/app/dist/main.mjs

# E2E image built from the current source, see e2e/docker-compose.e2e.yml
FROM node:24.20.0-alpine AS e2e

WORKDIR /app

ENV NODE_ENV=production

COPY --from=source-builder /app/dist ./dist

CMD [ "node", "/app/dist/main.mjs" ]

FROM debian:bookworm-slim AS artifacts-verified

WORKDIR /app

COPY package.json package-lock.json .npmrc .dockerignore ./
COPY tsconfig.json tsconfig.src.json tsconfig.view.json eslint.config.js vite.config.ts ./
COPY scripts/check-artifacts.sh ./scripts/check-artifacts.sh
COPY src ./src
COPY view ./view
COPY --exclude=**/target crates ./crates
COPY deploy ./deploy

RUN bash scripts/check-artifacts.sh

# Runtime image built from the artifacts in deploy/artifacts. Both artifacts
# are produced locally with `npm run build:artifacts`, so this build only
# copies files and never installs dependencies or compiles anything.
FROM node:24.20.0-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY --from=artifacts-verified /app/deploy/artifacts/server/main.mjs ./dist/main.mjs
COPY --from=artifacts-verified /app/deploy/artifacts/frontend-dist ./dist/view

CMD [ "node", "/app/dist/main.mjs" ]
