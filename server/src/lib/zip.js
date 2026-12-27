import fs from 'node:fs';
import path from 'node:path';
import archiver from 'archiver';

/** Zip the given files (paths relative to dir) into zipPath. */
export function zipFiles(dir, filenames, zipPath) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 6 } });
    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);
    for (const name of filenames) {
      archive.file(path.join(dir, name), { name });
    }
    archive.finalize();
  });
}
