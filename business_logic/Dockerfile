# ─────────────────────────────────────────────────────────────────────────────
# business_logic/Dockerfile
#
# Puppeteer needs a real Chromium. We let Puppeteer download its own
# bundled Chrome (exact version match) during `pnpm install`.
# System deps below are the shared libraries Chrome needs at runtime.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim

# ── System packages needed by Chrome ─────────────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
        # Core runtime libs
        ca-certificates \
        wget \
        gnupg \
        unzip \
        tar \
        xvfb \
        # Fonts (without these CJK/emoji text renders as boxes)
        fonts-liberation \
        fonts-noto-cjk \
        fonts-noto-color-emoji \
        # Chrome shared library dependencies (Debian Bookworm versions)
        libasound2 \
        libatk-bridge2.0-0 \
        libatk1.0-0 \
        libcairo2 \
        libcups2 \
        libdbus-1-3 \
        libdrm2 \
        libexpat1 \
        libfontconfig1 \
        libgbm1 \
        libglib2.0-0 \
        libgtk-3-0 \
        libnspr4 \
        libnss3 \
        libpango-1.0-0 \
        libpangocairo-1.0-0 \
        libstdc++6 \
        libx11-6 \
        libx11-xcb1 \
        libxcb1 \
        libxcomposite1 \
        libxcursor1 \
        libxdamage1 \
        libxext6 \
        libxfixes3 \
        libxi6 \
        libxkbcommon0 \
        libxrandr2 \
        libxrender1 \
        libxshmfence1 \
        libxss1 \
        libxtst6 \
        xdg-utils \
    && rm -rf /var/lib/apt/lists/*

# ── pnpm via corepack ─────────────────────────────────────────────────────────
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

# ── Tell Puppeteer to store its Chrome here (cached by Docker layer) ──────────
ENV PUPPETEER_CACHE_DIR=/root/.cache/puppeteer

WORKDIR /app

# Copy manifests first — so `pnpm install` (+ Chrome download) is cached
# unless package.json / lockfile changes
COPY package.json pnpm-lock.yaml ./

# Install all deps + let Puppeteer download its bundled Chrome (~300 MB)
RUN pnpm install --frozen-lockfile

# Force install Chrome to be absolutely sure it's in the cache dir
RUN npx puppeteer browsers install chrome

# ── Copy application source ───────────────────────────────────────────────────
COPY . .

# Ensure downloads dir exists
RUN mkdir -p /app/downloads

# ── Runtime env defaults (overridden by docker-compose) ──────────────────────
ENV NODE_ENV=production \
    PORT=3000 \
    SCRAPER_HEADLESS=true \
    DOWNLOADS_DIR=/app/downloads

EXPOSE 3000

# Run migrations then start inside Xvfb (Virtual Framebuffer) for WebGL support
CMD ["sh", "-c", "node_modules/.bin/sequelize-cli db:migrate && xvfb-run -s '-screen 0 1280x720x24' node index.js"]
