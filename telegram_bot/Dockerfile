# ─────────────────────────────────────────────────────────────────────────────
# telegram_bot/Dockerfile — no browser needed, slim image
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim

# ── pnpm via corepack ─────────────────────────────────────────────────────────
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

WORKDIR /app

# Copy manifests first for layer caching
COPY package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile

# ── Copy application source ───────────────────────────────────────────────────
COPY . .

# ── Runtime env defaults (overridden by docker-compose) ──────────────────────
ENV NODE_ENV=production \
    POLL_INTERVAL_MS=7000

# Run migrations then start the bot
CMD ["sh", "-c", "node_modules/.bin/sequelize-cli db:migrate && node index.js"]
