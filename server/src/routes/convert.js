import fs from 'node:fs';
import { Router } from 'express';
import { getConverter } from '../converters/registry.js';
import { cleanupJobDir, upload } from '../middleware/upload.js';

const router = Router();

router.post('/:tool', upload.array('files'), async (req, res) => {
  // covers success, early returns, errors, and client disconnects
  res.on('close', () => cleanupJobDir(req.jobDir));

  const converter = getConverter(req.params.tool);
  if (!converter) {
    return res.status(404).json({ error: `Unknown tool: ${req.params.tool}` });
  }
  if (!converter.available()) {
    return res.status(503).json({ error: converter.unavailableReason });
  }
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No files uploaded' });
  }
  if (converter.maxFiles && req.files.length > converter.maxFiles) {
    return res.status(400).json({ error: `This tool accepts at most ${converter.maxFiles} file(s)` });
  }

  let options = {};
  try {
    options = JSON.parse(req.body.options ?? '{}');
  } catch {
    // ignore malformed options and use defaults
  }

  try {
    const result = await converter.convert({ files: req.files, options, jobDir: req.jobDir });
    res.setHeader('Content-Type', result.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    fs.createReadStream(result.path).pipe(res);
  } catch (err) {
    console.error(`[convert:${req.params.tool}]`, err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Conversion failed — the file may be corrupted or unsupported.' });
    } else {
      res.destroy();
    }
  }
});

export default router;
