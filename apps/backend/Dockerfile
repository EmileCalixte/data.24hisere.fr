# Build context MUST be the monorepo root (not apps/backend), since this app
# depends on the workspace packages @live24hisere/core and @live24hisere/utils.
# Example: docker build -f apps/backend/Dockerfile .
#
# The image keeps the monorepo's folder layout (apps/backend, packages/core,
# packages/utils) instead of flattening it: pnpm's workspace symlinks rely on
# it, and so does MigrateCommand, which resolves the drizzle/migrations
# folder relative to apps/backend/dist at runtime (see
# src/commands/db/migrate.command.ts).

FROM node:22.21.0-alpine AS base
RUN corepack enable
# Without this, pnpm refuses some operations (e.g. `pnpm prune`) that would
# otherwise ask for interactive confirmation, since there's no TTY here.
ENV CI=true
WORKDIR /app

# ---- deps: full install (incl. devDependencies), needed to compile ----
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/utils/package.json packages/utils/package.json
RUN --mount=type=cache,target=/root/.local/share/pnpm/store,sharing=locked \
    pnpm install --frozen-lockfile --filter=@live24hisere/backend...

# ---- build: compile @live24hisere/core, @live24hisere/utils, then the API ----
FROM deps AS build
COPY tsconfig.json ./
COPY packages/core packages/core
COPY packages/utils packages/utils
COPY apps/backend apps/backend
RUN pnpm --filter=@live24hisere/backend... run build

# ---- prod-deps: same workspace subset, production dependencies only ----
# `pnpm prune` doesn't support `--filter` (it isn't workspace-filter-aware),
# and empirically removes production dependencies in this filtered-install
# context - so install directly with `--prod` instead of install-then-prune.
# `deps` and `prod-deps` are independent branches of the build graph (neither
# FROM's the other), so BuildKit may run them concurrently; the pnpm store
# cache mount they share must be `locked`, otherwise two concurrent pnpm
# installs writing to the same store can race and corrupt it.
FROM base AS prod-deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/utils/package.json packages/utils/package.json
RUN --mount=type=cache,target=/root/.local/share/pnpm/store,sharing=locked \
    pnpm install --frozen-lockfile --prod --filter=@live24hisere/backend...

# ---- runtime ----
FROM node:22.21.0-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY --from=prod-deps /app/node_modules node_modules
COPY --from=prod-deps /app/package.json package.json
COPY --from=prod-deps /app/pnpm-workspace.yaml pnpm-workspace.yaml
COPY --from=prod-deps /app/packages/core/package.json packages/core/package.json
COPY --from=prod-deps /app/packages/core/node_modules packages/core/node_modules
COPY --from=prod-deps /app/packages/utils/package.json packages/utils/package.json
COPY --from=prod-deps /app/packages/utils/node_modules packages/utils/node_modules
COPY --from=prod-deps /app/apps/backend/package.json apps/backend/package.json
COPY --from=prod-deps /app/apps/backend/node_modules apps/backend/node_modules

COPY --from=build /app/packages/core/dist packages/core/dist
COPY --from=build /app/packages/core/constants.d.ts packages/core/constants.d.ts
COPY --from=build /app/packages/core/types.d.ts packages/core/types.d.ts
COPY --from=build /app/packages/utils/dist packages/utils/dist
COPY --from=build /app/packages/utils/index.d.ts packages/utils/index.d.ts
COPY --from=build /app/apps/backend/dist apps/backend/dist

# Needed at runtime: MigrateCommand reads *.sql files from here (not compiled)
COPY apps/backend/drizzle apps/backend/drizzle

USER node

WORKDIR /app/apps/backend
EXPOSE 8000

# One-off CLI commands (migrations, user management, CSV import...) are run
# against this same image, overriding the default command, e.g.:
#   docker compose -f compose.prod.yml run --rm backend node dist/src/cli.js migrate
CMD ["node", "dist/src/main.js"]
