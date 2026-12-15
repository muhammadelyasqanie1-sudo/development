FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV DATABASE_PATH=/tmp/vantel-build.db
RUN npm run build
FROM base AS runner
ENV NODE_ENV=production
CMD ["npm", "start"]
