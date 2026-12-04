# Node-Version wie in ski-kunden-dialog
ARG NODE_VERSION=24.23.0-slim

FROM node:${NODE_VERSION} AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Baut ohne Datenbank: "prisma generate" braucht nur das Schema
RUN npm run build

# Nur das fertige Ergebnis von Nitro, ohne Quellcode und node_modules
FROM node:${NODE_VERSION} AS runner

# Sicherheitsupdates des Basis-Images einspielen und npm/corepack entfernen:
# Zur Laufzeit nicht gebraucht, bringt sonst die CVEs seiner eigenen
# Abhängigkeiten (tar, glob, minimatch, undici, …) ins Image
RUN apt-get update \
 && apt-get upgrade -y --no-install-recommends \
 && rm -rf /var/lib/apt/lists/* \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

# Ordnet das Paket in der GitHub Container Registry diesem Repo zu
LABEL org.opencontainers.image.source=https://github.com/SimonLoeffler1993/check-in
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=builder --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
