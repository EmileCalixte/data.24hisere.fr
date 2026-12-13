# Build context MUST be the monorepo root (not apps/frontend), since this app
# depends on the workspace packages @live24hisere/core and @live24hisere/utils.
# Example: docker build -f apps/frontend/Dockerfile .
#
# VITE_* variables are compiled into the static bundle at build time, so they
# are passed as build ARGs, not as container environment variables (the
# container is just static files).

FROM node:22.21.0-alpine AS base
RUN corepack enable
# Without this, pnpm refuses some operations that would otherwise ask for
# interactive confirmation, since there's no TTY here.
ENV CI=true
WORKDIR /app

# ---- deps: install the frontend + its workspace dependencies ----
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/utils/package.json packages/utils/package.json
RUN --mount=type=cache,target=/root/.local/share/pnpm/store,sharing=locked \
    pnpm install --frozen-lockfile --filter=@live24hisere/frontend...

# ---- build ----
FROM deps AS build

ARG VITE_API_URL
ARG VITE_UMAMI_URL
ARG VITE_UMAMI_WEBSITE_ID
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_UMAMI_URL=${VITE_UMAMI_URL} \
    VITE_UMAMI_WEBSITE_ID=${VITE_UMAMI_WEBSITE_ID}

COPY tsconfig.json ./
COPY packages/core packages/core
COPY packages/utils packages/utils
COPY apps/frontend apps/frontend

# Same as the root `pnpm build` script, scoped to the frontend (the root
# script scans every workspace project, which would error here since
# apps/backend was never installed in this image), then type-checks and
# builds. `licenses ls` reads package metadata from the pnpm store, so it
# needs the same cache mount as the `deps` stage's install - a cache mount
# isn't part of the image, it's only attached to the RUN step(s) that
# declare it.
RUN --mount=type=cache,target=/root/.local/share/pnpm/store,sharing=locked \
    pnpm licenses ls --json --filter=@live24hisere/frontend... > apps/frontend/src/assets/licenses.json \
    && pnpm --filter=@live24hisere/frontend... run build

# ---- runtime: static files served by nginx ----
FROM nginx:1.29-alpine AS runtime

COPY --from=build /app/apps/frontend/dist /usr/share/nginx/html
COPY apps/frontend/docker/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
