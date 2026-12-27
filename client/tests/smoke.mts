/**
 * Smoke test for every browser-tier converter. The runners are pure
 * (Uint8Array in, Uint8Array out) so they run in Node exactly as in the
 * browser. Run with: npm run smoke
 */
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { mergePdfs } from '../src/tools/pdf/merge.ts';
import { splitPdf } from '../src/tools/pdf/split.ts';
import { rotatePdf } from '../src/tools/pdf/rotate.ts';
import { extractPages, removePages } from '../src/tools/pdf/extractPages.ts';
import { watermarkPdf } from '../src/tools/pdf/watermark.ts';
import { addPageNumbers } from '../src/tools/pdf/pageNumbers.ts';
import { imagesToPdf } from '../src/tools/pdf/imagesToPdf.ts';
import { parsePageRanges } from '../src/tools/utils.ts';
import { renderNotebookHtml } from '../src/tools/notebook/renderNotebook.ts';
import { parseOptionalPixels, parsePercent, resolveDimensions } from '../src/tools/image/resolveDimensions.ts';
import { setJpegDensity } from '../src/tools/image/jpegDpi.ts';

const TINY_JPG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==',
  'base64',
);
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function samplePdf(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([595, 842]);
    page.drawText(`Page ${i + 1}`, { x: 50, y: 780, size: 24 });
  }
  return doc.save();
}

async function pageCount(data: Uint8Array): Promise<number> {
  return (await PDFDocument.load(data)).getPageCount();
}

const pdfA = { name: 'a.pdf', data: await samplePdf(3) };
const pdfB = { name: 'b.pdf', data: await samplePdf(2) };

// merge
{
  const result = await mergePdfs([pdfA, pdfB], {});
  assert.equal(await pageCount(result.data), 5, 'merge: 3+2 pages');
  console.log('✓ merge-pdf');
}

// split
{
  const result = await splitPdf([pdfA], {});
  const zip = await JSZip.loadAsync(result.data);
  assert.equal(Object.keys(zip.files).length, 3, 'split: one PDF per page');
  console.log('✓ split-pdf');
}

// rotate
{
  const result = await rotatePdf([pdfA], { angle: '90' });
  const doc = await PDFDocument.load(result.data);
  assert.equal(doc.getPages()[0].getRotation().angle, 90, 'rotate: 90 degrees');
  console.log('✓ rotate-pdf');
}

// extract pages
{
  const result = await extractPages([pdfA], { pages: '1,3' });
  assert.equal(await pageCount(result.data), 2, 'extract: pages 1 and 3');
  console.log('✓ extract-pages');
}

// remove pages
{
  const result = await removePages([pdfA], { pages: '2' });
  assert.equal(await pageCount(result.data), 2, 'remove: one of three pages');
  await assert.rejects(removePages([pdfA], { pages: '1-3' }), /every page/, 'remove: refuses to empty the PDF');
  console.log('✓ remove-pages');
}

// watermark
{
  const result = await watermarkPdf([pdfA], { text: 'DRAFT' });
  assert.equal(await pageCount(result.data), 3, 'watermark: page count unchanged');
  console.log('✓ watermark-pdf');
}

// page numbers
{
  const result = await addPageNumbers([pdfA], {});
  assert.equal(await pageCount(result.data), 3, 'page numbers: page count unchanged');
  console.log('✓ page-numbers');
}

// images to pdf
{
  const result = await imagesToPdf(
    [
      { name: 'photo.jpg', data: new Uint8Array(TINY_JPG) },
      { name: 'shot.png', data: new Uint8Array(TINY_PNG) },
    ],
    {},
  );
  assert.equal(await pageCount(result.data), 2, 'images: one page per image');
  console.log('✓ jpg-to-pdf');
}

// notebook -> HTML renderer (the pure half of ipynb-to-pdf)
{
  const fixture = {
    nbformat: 4,
    metadata: { kernelspec: { language: 'python' } },
    cells: [
      { cell_type: 'markdown', source: ['# My Analysis\n', 'Some *notes*.'] },
      {
        cell_type: 'code',
        execution_count: 1,
        source: 'def add(a, b):\n    return a + b\nprint(add(1, 2))',
        outputs: [
          { output_type: 'stream', name: 'stdout', text: ['3\n'] },
          {
            output_type: 'display_data',
            data: { 'image/png': TINY_PNG.toString('base64') },
          },
          {
            output_type: 'error',
            ename: 'ZeroDivisionError',
            evalue: 'division by zero',
            traceback: ['\u001b[0;31mZeroDivisionError\u001b[0m: division by zero'],
          },
        ],
      },
    ],
  };
  const html = renderNotebookHtml(fixture);
  assert.match(html, /<h1[^>]*>My Analysis<\/h1>/, 'notebook: markdown heading rendered');
  assert.match(html, /class="hljs"/, 'notebook: code cell highlighted');
  assert.match(html, /<img src="data:image\/png;base64,/, 'notebook: image output embedded');
  assert.ok(html.includes('ZeroDivisionError: division by zero'), 'notebook: traceback shown, ANSI stripped');
  assert.ok(!html.includes('\u001b'), 'notebook: no raw ANSI escapes remain');
  assert.ok(html.includes('3\n'), 'notebook: stream output shown');
  assert.throws(() => renderNotebookHtml({ foo: 1 }), /Jupyter notebook/, 'notebook: rejects non-notebooks');
  console.log('✓ ipynb-to-pdf (renderer)');
}

// image resize dimension logic (the pure half of resize-image)
{
  assert.deepEqual(resolveDimensions(4000, 3000, 800, undefined, true), { w: 800, h: 600 }, 'scale from width');
  assert.deepEqual(resolveDimensions(4000, 3000, undefined, 600, true), { w: 800, h: 600 }, 'scale from height');
  assert.deepEqual(resolveDimensions(4000, 3000, 1000, 600, true), { w: 800, h: 600 }, 'contain-fit inside both');
  assert.deepEqual(resolveDimensions(4000, 3000, 1000, 600, false), { w: 1000, h: 600 }, 'exact stretch');
  assert.deepEqual(resolveDimensions(4000, 3000, 1000, undefined, false), { w: 1000, h: 3000 }, 'exact, missing side kept');
  assert.deepEqual(resolveDimensions(100, 50, undefined, undefined, true), { w: 100, h: 50 }, 'nothing requested');
  assert.equal(resolveDimensions(4000, 3000, 1, undefined, true).h, 1, 'tiny target never rounds to 0');
  assert.equal(parseOptionalPixels('', 'Width'), undefined);
  assert.equal(parseOptionalPixels(' 800 ', 'Width'), 800);
  assert.throws(() => parseOptionalPixels('abc', 'Width'), /whole number/);
  assert.throws(() => parseOptionalPixels('0', 'Height'), /whole number/);
  assert.throws(() => parseOptionalPixels('20000', 'Width'), /whole number/);
  console.log('✓ resize-image (dimensions)');
}

// percent parsing + JPEG DPI patch (pure halves of the new resize options)
{
  assert.equal(parsePercent('', 'Width'), undefined);
  assert.equal(parsePercent('70', 'Width'), 70);
  assert.equal(parsePercent('12.5', 'Width'), 12.5);
  assert.throws(() => parsePercent('0', 'Width'), /percentage/);
  assert.throws(() => parsePercent('abc', 'Height'), /percentage/);

  const patched = setJpegDensity(new Uint8Array(TINY_JPG), 300);
  assert.equal(patched[13], 1, 'dpi: units set to dots-per-inch');
  assert.equal((patched[14] << 8) | patched[15], 300, 'dpi: X density = 300');
  assert.equal((patched[16] << 8) | patched[17], 300, 'dpi: Y density = 300');
  const notJpeg = new Uint8Array([1, 2, 3, 4]);
  assert.equal(setJpegDensity(notJpeg, 300), notJpeg, 'dpi: non-JPEG returned untouched');
  console.log('✓ resize-image (percent + DPI patch)');
}

// page range parsing
{
  assert.deepEqual(parsePageRanges('1,3-5', 10), [0, 2, 3, 4]);
  assert.throws(() => parsePageRanges('0', 10), /out of range/);
  assert.throws(() => parsePageRanges('abc', 10), /not a valid page/);
  assert.throws(() => parsePageRanges('9-99', 10), /out of range/);
  console.log('✓ parsePageRanges');
}

console.log('\nAll browser-tier converters pass.');
