import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import type { BrowserRunner } from '../types';
import { withSuffix } from '../utils';

export const watermarkPdf: BrowserRunner = async (files, options) => {
  const text = (options.text ?? '').trim() || 'CONFIDENTIAL';
  const doc = await PDFDocument.load(files[0].data, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    // size the watermark to roughly span the page diagonal
    const diagonal = Math.sqrt(width * width + height * height);
    const fontSize = Math.min(72, (diagonal * 0.8) / Math.max(text.length * 0.6, 1));
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    page.drawText(text, {
      x: width / 2 - (textWidth / 2) * Math.cos(Math.PI / 4),
      y: height / 2 - (textWidth / 2) * Math.sin(Math.PI / 4),
      size: fontSize,
      font,
      color: rgb(0.6, 0.6, 0.6),
      opacity: 0.25,
      rotate: degrees(45),
    });
  }
  return {
    data: await doc.save(),
    filename: withSuffix(files[0].name, 'watermarked'),
    mimeType: 'application/pdf',
  };
};
