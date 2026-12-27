# Tier B binaries baked in; add libreoffice + ocrmypdf here in Phase 3.
FROM node:20-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ghostscript poppler-utils qpdf \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src

ENV PORT=3000
EXPOSE 3000
CMD ["node", "src/index.js"]
