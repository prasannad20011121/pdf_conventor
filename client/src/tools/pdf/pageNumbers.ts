import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { BrowserRunner } from '../types';
import { withSuffix } from '../utils';

export const addPageNumbers: BrowserRunner = async (files) => {
  const doc = await PDFDocument.load(files[0].data, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;
  pages.forEach((page, i) => {
    const { width } = page.getSize();
    const label = `${i + 1} / ${total}`;
    const size = 10;
    const textWidth = font.widthOfTextAtSize(label, size);
    page.drawText(label, {
      x: width / 2 - textWidth / 2,
      y: 20,
      size,
      font,
      color: rgb(0.3, 0.3, 0.3),
    });
  });
  return {
    data: await doc.save(),
    filename: withSuffix(files[0].name, 'numbered'),
    mimeType: 'application/pdf',
  };
};
