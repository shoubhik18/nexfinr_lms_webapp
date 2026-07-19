# syntax=docker/dockerfile:1

# -----------------------------------------------------------------------------
# NexFinr LMS Webapp — production image (Next.js standalone)
# Serves the app on port 9000. API URL is baked in at build time (NEXT_PUBLIC_*).
# -----------------------------------------------------------------------------

FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

# -----------------------------------------------------------------------------
# Install dependencies (cached unless package-lock.json changes)
# -----------------------------------------------------------------------------
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# -----------------------------------------------------------------------------
# Build the Next.js standalone bundle
# -----------------------------------------------------------------------------
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_* vars are embedded into the client bundle at build time.
# Default assumes API on the same host at port 7000.
ARG NEXT_PUBLIC_API_URL=http://localhost:7000/api/v1
ARG NEXT_PUBLIC_CODE_COMPILER_API_URL=
ARG NEXT_PUBLIC_CODE_COMPILER_WS_URL=

ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production \
    NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_CODE_COMPILER_API_URL=${NEXT_PUBLIC_CODE_COMPILER_API_URL} \
    NEXT_PUBLIC_CODE_COMPILER_WS_URL=${NEXT_PUBLIC_CODE_COMPILER_WS_URL}

RUN npm run build

# -----------------------------------------------------------------------------
# Minimal runtime image
# -----------------------------------------------------------------------------
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=9000 \
    HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Standalone output (see next.config.ts `output: 'standalone'`)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 9000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||9000)+'/login',(r)=>{r.resume();process.exit(r.statusCode<500?0:1)}).on('error',()=>process.exit(1))"

CMD ["node", "server.js"]
