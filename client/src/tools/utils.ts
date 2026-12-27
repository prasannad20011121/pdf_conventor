/** "report.pdf" + "rotated" -> "report-rotated.pdf" */
export function withSuffix(filename: string, suffix: string, ext?: string): string {
  const dot = filename.lastIndexOf('.');
  const base = dot > 0 ? filename.slice(0, dot) : filename;
  const extension = ext ?? (dot > 0 ? filename.slice(dot + 1) : 'pdf');
  return `${base}-${suffix}.${extension}`;
}

/**
 * Parse a page spec like "1,3-5,8" into sorted, unique zero-based indices.
 * Throws with a user-readable message on invalid input or out-of-range pages.
 */
export function parsePageRanges(spec: string, pageCount: number): number[] {
  const indices = new Set<number>();
  const parts = spec.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) {
    throw new Error('Enter at least one page, e.g. "1,3-5"');
  }
  for (const part of parts) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!match) {
      throw new Error(`"${part}" is not a valid page or range (use e.g. "1,3-5")`);
    }
    const start = parseInt(match[1], 10);
    const end = match[2] ? parseInt(match[2], 10) : start;
    if (start < 1 || end > pageCount || start > end) {
      throw new Error(`"${part}" is out of range — the PDF has ${pageCount} page(s)`);
    }
    for (let page = start; page <= end; page++) {
      indices.add(page - 1);
    }
  }
  return [...indices].sort((a, b) => a - b);
}
