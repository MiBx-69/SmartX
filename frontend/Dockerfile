# ============================================================
# Smart Exchange Frontend Dockerfile
# React + Vite + Express Gateway
# ============================================================

# ---------- Build Stage ----------
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

# ---------- Runtime Stage ----------
FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV BACKEND_URL=http://backend:4000

RUN apk add --no-cache \
    wget \
    dumb-init

# Install only the runtime dependencies needed by the gateway server
RUN npm init -y \
 && npm install --omit=dev \
    express \
    http-proxy-middleware

COPY server.js ./
COPY --from=builder /app/dist ./dist

RUN addgroup -g 1001 -S nodejs \
 && adduser -S nodejs -u 1001

RUN chown -R nodejs:nodejs /app

USER nodejs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=5 \
CMD wget -qO- http://localhost:3000/ || exit 1

ENTRYPOINT ["dumb-init","--"]

CMD ["node","server.js"]