import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import multer from 'multer';

const ROOT = path.join(os.tmpdir(), 'filetools-jobs');

export async function makeJobDir() {
  const dir = path.join(ROOT, crypto.randomUUID());
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export async function cleanupJobDir(dir) {
  if (!dir) return;
  try {
    await fs.rm(dir, { recursive: true, force: true });
  } catch {
    // best effort — temp dir is cleaned by the OS eventually
  }
}

export const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, _file, cb) => {
      try {
        if (!req.jobDir) req.jobDir = await makeJobDir();
        cb(null, req.jobDir);
      } catch (err) {
        cb(err);
      }
    },
    filename: (_req, file, cb) => {
      cb(null, `in-${Date.now()}-${file.originalname.replace(/[^\w.-]/g, '_')}`);
    },
  }),
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 20,
  },
});
