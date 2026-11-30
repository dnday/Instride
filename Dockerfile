# ---------- Stage 1: build Next.js (static export) ----------
FROM node:20-alpine AS builder
WORKDIR /app

# Variabel NEXT_PUBLIC_* ditanam saat build, jadi dikirim sebagai build args
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
# Di VM aplikasi disajikan dari root domain, jadi BASE_PATH kosong
ARG BASE_PATH=""
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID \
    BASE_PATH=$BASE_PATH \
    NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---------- Stage 2: sajikan dengan Caddy (HTTPS Let's Encrypt otomatis) ----------
FROM caddy:2.8.4-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/out /srv
