# ------------------------------------
# Build Angular application using Node
FROM node:22-alpine AS build

# Create/enter working directory
WORKDIR /app

# Copy package.json into the workdir and install packages
# This is relative to the 'context' set in the docker-compose
COPY /frontend/package*.json .
RUN npm ci

# Copy the application into the workdir and build it
COPY /frontend .
RUN npm run build

# ------------------------------------
# New build stage; doesn't inherit node etc
# Serve using Caddy
FROM caddy:2-alpine

# Copy Caddyfile into the default location where Caddy looks for its config
COPY caddy/Caddyfile /etc/caddy/Caddyfile

# Copies the completed build files into caddy's default directory
# for serving files. 
# --from=build refers to the previous build step (AS build)
COPY --from=build /app/dist/riddaradb/browser /usr/share/caddy

# Expose port 80 so that Caddy can listen
EXPOSE 80