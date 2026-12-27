import { PDFDocument } from 'pdf-lib';
import type { BrowserRunner } from '../types';

function isPng(data: Uint8Array): boolean {
  return data.length > 4 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47;
}

export const imagesToPdf: BrowserRunner = async (files) => {
  const doc = await PDFDocument.create();
  for (const file of files) {
    const image = isPng(file.data) ? await doc.embedPng(file.data) : await doc.embedJpg(file.data);
    const page = doc.addPage([image.width, image.height]);
    page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
  }
  return {
    data: await doc.save(),
    filename: 'images.pdf',
    mimeType: 'application/pdf',
  };
};
