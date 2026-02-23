# ── VitalSense Backend ──────────────────────────
FROM node:20-alpine AS base
WORKDIR /app

# Install production deps only
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy source
COPY . .

# Create uploads dir
RUN mkdir -p uploads

# Non-root user for security
RUN addgroup -g 1001 -S vitalsense && \
    adduser -S vitalsense -u 1001 -G vitalsense && \
    chown -R vitalsense:vitalsense /app
USER vitalsense

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

CMD ["node", "server.js"]
