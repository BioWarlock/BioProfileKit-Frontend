# Multi-stage build für optimale Image-Größe

# Stage 1: Build
FROM node:24-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --include=dev

# Copy source code
COPY . .

# Plausible events go through the same-origin proxy in nginx.conf (/stats/event).
ARG VITE_PLAUSIBLE_ENDPOINT=/stats/event
ENV VITE_PLAUSIBLE_ENDPOINT=$VITE_PLAUSIBLE_ENDPOINT

# Build production
RUN npm run build

# Stage 2: Production
FROM nginx:alpine

# Copy build artifacts from the build stage
COPY --from=builder /app/dist /usr/share/nginx/html

# nginx.conf is a template: the entrypoint fills in the DNS resolver from
# /etc/resolv.conf and writes it to /etc/nginx/conf.d/default.conf.
COPY nginx.conf /etc/nginx/templates/default.conf.template
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_FILTER=^NGINX_

# Expose port 80
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:80 || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]