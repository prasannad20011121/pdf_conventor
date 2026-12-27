import { PDFDocument } from 'pdf-lib';
import type { BrowserRunner } from '../types';
import { parsePageRanges, withSuffix } from '../utils';

export const extractPages: BrowserRunner = async (files, options) => {
  const src = await PDFDocument.load(files[0].data, { ignoreEncryption: true });
  const indices = parsePageRanges(options.pages, src.getPageCount());
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indices);
  for (const page of pages) {
    out.addPage(page);
  }
  return {
    data: await out.save(),
    filename: withSuffix(files[0].name, 'extracted'),
    mimeType: 'application/pdf',
  };
};

export const removePages: BrowserRunner = async (files, options) => {
  const src = await PDFDocument.load(files[0].data, { ignoreEncryption: true });
  const pageCount = src.getPageCount();
  const toRemove = new Set(parsePageRanges(options.pages, pageCount));
  if (toRemove.size >= pageCount) {
    throw new Error('Cannot remove every page — the PDF would be empty');
  }
  const keep = src.getPageIndices().filter((i) => !toRemove.has(i));
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, keep);
  for (const page of pages) {
    out.addPage(page);
  }
  return {
    data: await out.save(),
    filename: withSuffix(files[0].name, 'pages-removed'),
    mimeType: 'application/pdf',
  };
};
