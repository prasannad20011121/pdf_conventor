import JSZip from 'jszip';
import type { ToolResult } from '../types';

export const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** Sniff PNG/WebP by magic bytes; everything else is treated as JPEG. */
export function detectMime(data: Uint8Array): string {
  if (data.length > 3 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e) {
    return 'image/png';
  }
  if (
    data.length > 11 &&
    data[8] === 0x57 && data[9] === 0x45 && data[10] === 0x42 && data[11] === 0x50
  ) {
    return 'image/webp';
  }
  return 'image/jpeg';
}

export async function decodeImage(data: Uint8Array): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(new Blob([new Uint8Array(data)]));
  } catch {
    throw new Error('Could not read this image — the file may be corrupted or an unsupported format');
  }
}

/** Draw at the given size; pass a background color when encoding to JPEG so transparency doesn't turn black. */
export function drawResized(
  source: ImageBitmap,
  w: number,
  h: number,
  background?: string,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  return canvas;
}

export function encodeCanvas(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error(`Could not encode the image as ${EXT_BY_MIME[mimeType] ?? mimeType}`));
          return;
        }
        resolve(new Uint8Array(await blob.arrayBuffer()));
      },
      mimeType,
      quality,
    );
  });
}

/**
 * Binary-search the encoder quality until the output fits targetBytes.
 * If even the lowest quality is too big, returns the smallest achievable.
 */
export async function encodeToTargetSize(
  canvas: HTMLCanvasElement,
  mimeType: string,
  targetBytes: number,
): Promise<Uint8Array> {
  let lo = 0.05;
  let hi = 0.95;
  let best: Uint8Array | null = null;
  let smallest: Uint8Array | null = null;
  for (let i = 0; i < 8; i++) {
    const quality = (lo + hi) / 2;
    const bytes = await encodeCanvas(canvas, mimeType, quality);
    if (!smallest || bytes.length < smallest.length) smallest = bytes;
    if (bytes.length <= targetBytes) {
      best = bytes; // fits — try higher quality
      lo = quality;
    } else {
      hi = quality;
    }
  }
  return best ?? smallest!;
}

export interface ProcessedImage {
  name: string;
  data: Uint8Array;
  mime: string;
}

/** One image downloads directly; several get bundled into a ZIP. */
export async function singleOrZip(results: ProcessedImage[], zipName: string): Promise<ToolResult> {
  if (results.length === 1) {
    return { data: results[0].data, filename: results[0].name, mimeType: results[0].mime };
  }
  const zip = new JSZip();
  for (const result of results) {
    zip.file(result.name, result.data);
  }
  return {
    data: await zip.generateAsync({ type: 'uint8array' }),
    filename: zipName,
    mimeType: 'application/zip',
  };
}
