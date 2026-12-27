import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { BrowserRunner } from '../types';
import { NOTEBOOK_CSS, renderNotebookHtml } from './renderNotebook';

const PAGE_WIDTH_PX = 794; // A4 width at 96dpi
const PADDING_PX = 32;

export const notebookToPdf: BrowserRunner = async (files) => {
  const text = new TextDecoder().decode(files[0].data);
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('This file is not a valid .ipynb (could not parse it as JSON)');
  }
  const html = renderNotebookHtml(json);

  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE_WIDTH_PX}px;background:#fff;`;
  host.innerHTML = `<style>${NOTEBOOK_CSS}</style><div style="padding:${PADDING_PX}px">${html}</div>`;
  document.body.appendChild(host);

  try {
    // let embedded base64 images decode before rasterizing
    await Promise.all(
      Array.from(host.querySelectorAll('img')).map((img) => img.decode().catch(() => {})),
    );

    const canvas = await html2canvas(host, { scale: 2, backgroundColor: '#ffffff', logging: false });
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidthPt = pdf.internal.pageSize.getWidth();
    const pageHeightPt = pdf.internal.pageSize.getHeight();
    const pageHeightPx = Math.floor(canvas.width * (pageHeightPt / pageWidthPt));
    const pageCount = Math.max(1, Math.ceil(canvas.height / pageHeightPx));

    for (let i = 0; i < pageCount; i++) {
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = Math.min(pageHeightPx, canvas.height - i * pageHeightPx);
      const ctx = slice.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, i * pageHeightPx, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
      if (i > 0) pdf.addPage();
      const sliceHeightPt = (slice.height / canvas.width) * pageWidthPt;
      pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pageWidthPt, sliceHeightPt);
    }

    return {
      data: new Uint8Array(pdf.output('arraybuffer')),
      filename: `${files[0].name.replace(/\.ipynb$/i, '')}.pdf`,
      mimeType: 'application/pdf',
    };
  } finally {
    host.remove();
  }
};
