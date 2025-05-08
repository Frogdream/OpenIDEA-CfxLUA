# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json tsconfig.json ./
RUN npm install

# Copy source files
COPY src ./src

# Build the app
RUN npm run build

# Stage 2: Run
FROM node:20-alpine

WORKDIR /app

# Install only production deps
COPY package*.json ./
RUN npm install --omit=dev

# Copy built files from builder stage
COPY --from=builder /app/dist ./dist

# If you have any static files or views, copy them here too if needed
# COPY --from=builder /app/public ./public
COPY .env .env
COPY views views
COPY static static

# Expose your app's port
EXPOSE 8001

# Start the app
CMD ["node", "dist/index.js"]
