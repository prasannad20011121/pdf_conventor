import cors from 'cors';
import express from 'express';
import multer from 'multer';
import { detectBinaries } from './lib/binaries.js';
import { listConverters } from './converters/registry.js';
import convertRouter from './routes/convert.js';

const app = express();
app.use(cors());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, tools: listConverters() });
});

app.use('/api/convert', convertRouter);

// eslint-disable-next-line no-unused-vars -- express identifies error handlers by arity
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File is too large — the limit is 25 MB per file.'
        : `Upload failed: ${err.message}`;
    return res.status(413).json({ error: message });
  }
  console.error('[server]', err);
  res.status(500).json({ error: 'Unexpected server error' });
});

const port = process.env.PORT ?? 3000;
const binaries = await detectBinaries();
app.listen(port, () => {
  console.log(`filetools server listening on :${port}`);
  console.log('binaries:', binaries);
  for (const tool of listConverters()) {
    console.log(`  ${tool.available ? '✓' : '✗'} ${tool.id}`);
  }
});
