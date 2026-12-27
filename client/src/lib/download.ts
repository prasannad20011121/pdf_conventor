export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function downloadBytes(data: Uint8Array, filename: string, mimeType: string): void {
  // copy into a fresh Uint8Array so the Blob sees a plain ArrayBuffer
  downloadBlob(new Blob([new Uint8Array(data)], { type: mimeType }), filename);
}
