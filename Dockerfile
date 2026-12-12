ARG NODE_VERSION="23"

# Build Stage
FROM node:${NODE_VERSION}-alpine AS builder
WORKDIR /app

RUN npm install -g pnpm

# Environment variables
ENV NEXT_TELEMETRY_DISABLED="1"

# Copy package files first (for better caching)
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy application code
COPY . .

# Build for production
RUN pnpm run build && \
    pnpm prune --production

# Production stage
FROM node:${NODE_VERSION}-alpine
WORKDIR /app

# Environment variables for production stage
ENV NODE_ENV="production"
ENV NEXT_TELEMETRY_DISABLED="1"

# Copy necessary files from build stage (these are not included in "standalone" application)
COPY --from=builder /app/public ./public
COPY --from=builder /app/public/.well-known ./public/.well-known
COPY --from=builder /app/public/images ./public/images
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/.next/server ./.next/server

# Expose port
EXPOSE 3000

# Start the Next.js application
CMD ["node", "server.js"]
