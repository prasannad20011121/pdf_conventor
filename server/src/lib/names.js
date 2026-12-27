/** "report.pdf" + "compressed" -> "report-compressed.pdf" */
export function withSuffix(filename, suffix, ext) {
  const dot = filename.lastIndexOf('.');
  const base = dot > 0 ? filename.slice(0, dot) : filename;
  const extension = ext ?? (dot > 0 ? filename.slice(dot + 1) : 'pdf');
  return `${base}-${suffix}.${extension}`;
}

/** Strip anything that could break a Content-Disposition header or a shell arg. */
export function safeName(filename) {
  return filename.replace(/[^\w.\- ]/g, '_');
}
