import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import type { BrowserRunner } from '../types';

export const splitPdf: BrowserRunner = async (files) => {
  const source = files[0];
  const src = await PDFDocument.load(source.data, { ignoreEncryption: true });
  const base = source.name.replace(/\.pdf$/i, '');
  const zip = new JSZip();
  for (let i = 0; i < src.getPageCount(); i++) {
    const doc = await PDFDocument.create();
    const [page] = await doc.copyPages(src, [i]);
    doc.addPage(page);
    zip.file(`${base}-page-${i + 1}.pdf`, await doc.save());
  }
  return {
    data: await zip.generateAsync({ type: 'uint8array' }),
    filename: `${base}-split.zip`,
    mimeType: 'application/zip',
  };
};
