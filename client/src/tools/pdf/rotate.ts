import { PDFDocument, degrees } from 'pdf-lib';
import type { BrowserRunner } from '../types';
import { withSuffix } from '../utils';

export const rotatePdf: BrowserRunner = async (files, options) => {
  const angle = parseInt(options.angle, 10) || 90;
  const doc = await PDFDocument.load(files[0].data, { ignoreEncryption: true });
  for (const page of doc.getPages()) {
    page.setRotation(degrees((page.getRotation().angle + angle) % 360));
  }
  return {
    data: await doc.save(),
    filename: withSuffix(files[0].name, 'rotated'),
    mimeType: 'application/pdf',
  };
};
