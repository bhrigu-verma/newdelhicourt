# Multi-stage build for Court Data Fetcher

# Stage 1: Build backend
FROM node:18-alpine AS backend-builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci --only=production

# Generate Prisma client
RUN npx prisma generate

# Copy source code
COPY src/backend ./src/backend/
COPY tsconfig*.json ./

# Build backend
RUN npm run build:backend

# Stage 2: Build frontend
FROM node:18-alpine AS frontend-builder

WORKDIR /app

# Copy frontend package files
COPY src/frontend/package*.json ./src/frontend/
COPY src/frontend/tailwind.config.js ./src/frontend/
COPY src/frontend/postcss.config.js ./src/frontend/

# Install frontend dependencies
WORKDIR /app/src/frontend
RUN npm ci

# Copy frontend source code
COPY src/frontend/src ./src/
COPY src/frontend/public ./public/
COPY src/frontend/tsconfig.json ./

# Build frontend
RUN npm run build

# Stage 3: Production runtime
FROM node:18-alpine AS production

# Install system dependencies
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    freetype-dev \
    harfbuzz \
    ca-certificates \
    ttf-freefont

# Set environment variables for Playwright
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
ENV PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium-browser

# Create app directory
WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Copy built backend
COPY --from=backend-builder /app/dist ./dist
COPY --from=backend-builder /app/node_modules ./node_modules
COPY --from=backend-builder /app/package*.json ./

# Copy built frontend
COPY --from=frontend-builder /app/src/frontend/build ./public

# Copy Prisma files
COPY --from=backend-builder /app/prisma ./prisma

# Create uploads directory
RUN mkdir -p uploads/pdfs logs

# Set ownership
RUN chown -R nextjs:nodejs /app
USER nextjs

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start the application
CMD ["npm", "start"] 