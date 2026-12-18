# syntax=docker/dockerfile:1

FROM rust:1.94-bookworm AS backend
WORKDIR /app/api
COPY api/Cargo.toml api/Cargo.lock ./
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    mkdir src && touch src/main.rs && cargo fetch --locked
COPY api/src ./src
ARG PROFILE=release
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/app/api/target \
    cargo install --path . --locked --profile "$PROFILE" --root /out

FROM scratch AS server-artifact
COPY --from=backend /out/bin/portfolio-api /

FROM node:24.20.0-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY tsconfig.json tsconfig.view.json tsconfig.e2e.json vite.config.ts ./
COPY view ./view
RUN npx vite build --emptyOutDir true

FROM debian:bookworm-slim AS runtime
WORKDIR /app
CMD ["/app/portfolio-api"]

FROM runtime AS e2e
COPY --from=backend /out/bin/portfolio-api ./
COPY --from=frontend /app/dist/view ./dist/view

FROM debian:bookworm-slim AS artifacts-verified
WORKDIR /app
COPY package.json package-lock.json .npmrc .dockerignore Dockerfile ./
COPY tsconfig.json tsconfig.view.json eslint.config.js vite.config.ts ./
COPY scripts/check-artifacts.sh ./scripts/check-artifacts.sh
COPY api ./api
COPY view ./view
COPY --exclude=**/target crates ./crates
COPY deploy ./deploy
RUN bash scripts/check-artifacts.sh

FROM runtime AS production
COPY --chmod=755 --from=artifacts-verified /app/deploy/artifacts/server/portfolio-api ./
COPY --from=artifacts-verified /app/deploy/artifacts/frontend-dist ./dist/view
