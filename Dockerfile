
FROM node:24-bookworm-slim

WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@10.0.0 --activate

# Copy workspace configuration and package manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

COPY apps/web/package.json ./apps/web/package.json
COPY apps/api/package.json ./apps/api/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json

# Copy Prisma configuration and schema BEFORE installing dependencies
COPY apps/api/prisma.config.ts ./apps/api/prisma.config.ts
COPY apps/api/prisma ./apps/api/prisma

# Provide a build-time DATABASE_URL for Prisma client generation.
# Docker Compose will provide the real database URL at runtime.
ARG DATABASE_URL=postgresql://postgres:postgres@localhost:5432/pocketwatch?schema=public

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy application source
COPY . .

EXPOSE 3000 3001

