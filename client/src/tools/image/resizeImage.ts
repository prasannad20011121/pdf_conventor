import type { BrowserRunner } from '../types';
import { withSuffix } from '../utils';
import { parseOptionalPixels, parsePercent, resolveDimensions } from './resolveDimensions';
import { setJpegDensity } from './jpegDpi';
import {
  EXT_BY_MIME,
  decodeImage,
  detectMime,
  drawResized,
  encodeCanvas,
  singleOrZip,
  type ProcessedImage,
} from './imageUtils';

const FORMAT_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

async function resizeOne(
  file: { name: string; data: Uint8Array },
  options: Record<string, string>,
): Promise<ProcessedImage> {
  const bitmap = await decodeImage(file.data);

  let reqW: number | undefined;
  let reqH: number | undefined;
  if (options.unit === 'pixels') {
    reqW = parseOptionalPixels(options.width, 'Width');
    reqH = parseOptionalPixels(options.height, 'Height');
    if (reqW == null && reqH == null) {
      bitmap.close();
      throw new Error('Enter a width and/or a height in pixels');
    }
  } else {
    const pctW = parsePercent(options.width, 'Width');
    const pctH = parsePercent(options.height, 'Height');
    if (pctW == null && pctH == null) {
      bitmap.close();
      throw new Error('Enter a percentage for the new size');
    }
    reqW = pctW != null ? Math.max(1, Math.round((bitmap.width * pctW) / 100)) : undefined;
    reqH = pctH != null ? Math.max(1, Math.round((bitmap.height * pctH) / 100)) : undefined;
  }

  const { w, h } = resolveDimensions(
    bitmap.width,
    bitmap.height,
    reqW,
    reqH,
    options.keepAspect !== 'no',
  );

  const mime = FORMAT_MIME[options.format] ?? detectMime(file.data);
  const background =
    mime === 'image/jpeg' ? (options.background === 'black' ? '#000000' : '#ffffff') : undefined;
  const canvas = drawResized(bitmap, w, h, background);
  bitmap.close();

  const qualityPct = Number((options.quality ?? '').trim() || '90');
  const quality = Math.min(100, Math.max(1, qualityPct)) / 100;
  let data = await encodeCanvas(canvas, mime, mime === 'image/png' ? undefined : quality);

  const dpi = Number((options.resolution ?? '').trim());
  if (mime === 'image/jpeg' && Number.isInteger(dpi) && dpi >= 1 && dpi <= 2400) {
    data = setJpegDensity(data, dpi);
  }

  return { name: withSuffix(file.name, `${w}x${h}`, EXT_BY_MIME[mime]), data, mime };
}

export const resizeImage: BrowserRunner = async (files, options) => {
  const results: ProcessedImage[] = [];
  for (const file of files) {
    results.push(await resizeOne(file, options));
  }
  return singleOrZip(results, 'resized-images.zip');
};
