# ==============================================================================
# FIGHTCORE — DOCKERFILE MULTI-STAGE OTIMIZADO (NEXT.JS 16+ STANDALONE)
# ==============================================================================

# 1. Dependências
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

# 2. Builder
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Desativa telemetria durante o build
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Variáveis dummy para build estático
ENV NEXT_PUBLIC_SUPABASE_URL=https://yawtwtiltxzixkytanic.supabase.co
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlhd3R3dGlsdHh6aXhreXRhbmljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUyNDcxODcsImV4cCI6MjExMDgyMzE4N30.puLJAJDilXJEsKnXWKmDrp92PBWEhuLhUYWhcrQCd6s

RUN npm run build

# 3. Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Configura cache e arquivos estáticos compilados
RUN mkdir .next
RUN chown nextjs:nodejs .next

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
