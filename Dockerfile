# syntax=docker/dockerfile:1

# ---------- Shared base: Node + pnpm ----------
FROM node:24-alpine AS base
RUN npm install --global pnpm@12.16.1
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# ---------- Build: all dependencies + TypeScript compile ----------
FROM base AS build
RUN pnpm install --frozen-lockfile
COPY tsconfig.json ./
COPY src ./src
RUN pnpm build

# ---------- Runtime dependencies only (no TypeScript, drizzle-kit...) ----------
FROM base AS deps
RUN pnpm install --frozen-lockfile --prod

# ---------- Final image: what actually runs ----------
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# Applied automatically at startup
COPY drizzle ./drizzle
# Welcome card templates
COPY assets ./assets
# Env defaults only; the real values come from the container's environment (compose env_file)
COPY src/.env ./src/.env
USER node
CMD ["node", "dist/index.js"]
