# FileTools

An iLovePDF-style file conversion website — lightweight, scalable, low cost.

## Architecture

Tools are split into three tiers:

- **Tier A (browser)** — pure PDF manipulation runs entirely in the user's
  browser with `pdf-lib`. Zero server cost, files never leave the device:
  merge, split, rotate, extract/remove pages, watermark, page numbers, JPG→PDF.
- **Tier B (server, sync)** — fast jobs that need native binaries, spawned by
  Express in a per-request temp dir: Compress (Ghostscript), PDF→JPG (poppler).
- **Tier C (server, async — later)** — slow jobs (Office↔PDF via LibreOffice,
  OCR) behind a queue. Not built yet.

```
client/   React + Vite frontend (deploy: Vercel/Netlify)
server/   Express API in Docker with gs/poppler/qpdf (deploy: Render/Railway)
```

## Run locally

```sh
# terminal 1 — API on :3000
cd server && npm install && npm run dev

# terminal 2 — UI on :5173 (proxies /api to :3000)
cd client && npm install && npm run dev
```

Browser-tier tools work with no server at all. Server-tier tools (Compress,
PDF→JPG) additionally need Ghostscript and poppler installed locally — or run
the server via Docker, which includes them:

```sh
cd server
docker build -t filetools-server .
docker run -p 3000:3000 filetools-server
```

`GET /api/health` lists each server tool and whether its binary is available.

## Adding a new tool

- **Browser tool:** add a runner in `client/src/tools/pdf/`, register it in
  `client/src/tools/registry.ts`.
- **Server tool:** add a converter module in `server/src/converters/` (id,
  accepts, available(), convert()), register it in
  `server/src/converters/registry.js`, then add a client registry entry with
  `tier: 'server'`.

## Verify

```sh
cd client
npm run build   # typecheck + production build
npm run smoke   # runs every browser-tier converter against generated sample files
```
