import { PDFDocument } from 'pdf-lib';
import type { BrowserRunner } from '../types';

export const mergePdfs: BrowserRunner = async (files) => {
  const out = await PDFDocument.create();
  for (const file of files) {
    const src = await PDFDocument.load(file.data, { ignoreEncryption: true });
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const page of pages) {
      out.addPage(page);
    }
  }
  return {
    data: await out.save(),
    filename: 'merged.pdf',
    mimeType: 'application/pdf',
  };
};
