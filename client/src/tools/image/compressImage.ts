import type { BrowserRunner } from '../types';
import { withSuffix } from '../utils';
import {
  EXT_BY_MIME,
  decodeImage,
  drawResized,
  encodeCanvas,
  encodeToTargetSize,
  singleOrZip,
  type ProcessedImage,
} from './imageUtils';

const QUALITY: Record<string, number> = {
  high: 0.85,
  medium: 0.7,
  low: 0.5,
};

async function compressOne(
  file: { name: string; data: Uint8Array },
  options: Record<string, string>,
): Promise<ProcessedImage> {
  const mime = options.format === 'webp' ? 'image/webp' : 'image/jpeg';
  const bitmap = await decodeImage(file.data);
  const canvas = drawResized(
    bitmap,
    bitmap.width,
    bitmap.height,
    mime === 'image/jpeg' ? '#ffffff' : undefined,
  );
  bitmap.close();

  let data: Uint8Array;
  if (options.mode === 'target') {
    const kb = Number((options.targetKb ?? '').trim());
    if (!Number.isInteger(kb) || kb < 1) {
      throw new Error('Enter a target size in KB (e.g. 200) to use "Target file size" mode');
    }
    data = await encodeToTargetSize(canvas, mime, kb * 1024);
  } else {
    data = await encodeCanvas(canvas, mime, QUALITY[options.mode] ?? QUALITY.medium);
  }
  return { name: withSuffix(file.name, 'compressed', EXT_BY_MIME[mime]), data, mime };
}

export const compressImage: BrowserRunner = async (files, options) => {
  const results: ProcessedImage[] = [];
  for (const file of files) {
    results.push(await compressOne(file, options));
  }
  return singleOrZip(results, 'compressed-images.zip');
};
