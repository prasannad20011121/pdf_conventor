import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { binaryAvailable, binaryCommand } from '../lib/binaries.js';
import { safeName } from '../lib/names.js';
import { zipFiles } from '../lib/zip.js';

const run = promisify(execFile);

export default {
  id: 'pdf-to-jpg',
  name: 'PDF to JPG',
  maxFiles: 1,
  available: () => binaryAvailable('pdftoppm'),
  unavailableReason: 'PDF to JPG is unavailable — poppler is not installed on this server.',
  async convert({ files, options, jobDir }) {
    const input = files[0].path;
    const base = safeName(files[0].originalname).replace(/\.pdf$/i, '');
    const dpi = options.quality === 'high' ? '300' : '150';
    await run(
      binaryCommand('pdftoppm'),
      ['-jpeg', '-r', dpi, input, path.join(jobDir, 'page')],
      { timeout: 120_000 },
    );

    const images = (await fs.readdir(jobDir))
      .filter((name) => name.startsWith('page') && name.endsWith('.jpg'))
      .sort();
    if (images.length === 0) {
      throw new Error('No pages could be rendered from this PDF');
    }
    if (images.length === 1) {
      return {
        path: path.join(jobDir, images[0]),
        filename: `${base}.jpg`,
        mimeType: 'image/jpeg',
      };
    }

    const zipPath = path.join(jobDir, 'images.zip');
    await zipFiles(jobDir, images, zipPath);
    return {
      path: zipPath,
      filename: `${base}-images.zip`,
      mimeType: 'application/zip',
    };
  },
};
