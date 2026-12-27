import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { binaryAvailable, binaryCommand } from '../lib/binaries.js';
import { safeName, withSuffix } from '../lib/names.js';

const run = promisify(execFile);

const LEVELS = {
  low: '/prepress',
  medium: '/ebook',
  high: '/screen',
};

export default {
  id: 'compress-pdf',
  name: 'Compress PDF',
  maxFiles: 1,
  available: () => binaryAvailable('gs'),
  unavailableReason: 'Compression is unavailable — Ghostscript is not installed on this server.',
  async convert({ files, options, jobDir }) {
    const input = files[0].path;
    const output = path.join(jobDir, 'compressed.pdf');
    const level = LEVELS[options.level] ?? LEVELS.medium;
    await run(
      binaryCommand('gs'),
      [
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.5',
        `-dPDFSETTINGS=${level}`,
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        `-sOutputFile=${output}`,
        input,
      ],
      { timeout: 120_000 },
    );
    return {
      path: output,
      filename: withSuffix(safeName(files[0].originalname), 'compressed'),
      mimeType: 'application/pdf',
    };
  },
};
