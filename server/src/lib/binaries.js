import { execFile } from 'node:child_process';

const CHECKS = {
  gs: {
    cmd: process.platform === 'win32' ? 'gswin64c' : 'gs',
    args: ['--version'],
  },
  pdftoppm: { cmd: 'pdftoppm', args: ['-v'] },
  qpdf: { cmd: 'qpdf', args: ['--version'] },
};

const available = {};

function probe(name) {
  const { cmd, args } = CHECKS[name];
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 10_000 }, (err) => {
      available[name] = !err;
      resolve();
    });
  });
}

export async function detectBinaries() {
  await Promise.all(Object.keys(CHECKS).map(probe));
  return { ...available };
}

export function binaryAvailable(name) {
  return available[name] === true;
}

export function binaryCommand(name) {
  return CHECKS[name].cmd;
}
