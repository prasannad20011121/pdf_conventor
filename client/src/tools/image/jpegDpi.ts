/**
 * Set the DPI stored in a JPEG's JFIF APP0 header (pure byte patch — pixel
 * data is untouched). Returns the input unchanged if there is no JFIF
 * header to patch.
 *
 * Layout: SOI(0-1) FFD8 · APP0 marker(2-3) FFE0 · length(4-5) ·
 * "JFIF\0"(6-10) · version(11-12) · units(13) · Xdensity(14-15) ·
 * Ydensity(16-17)
 */
export function setJpegDensity(bytes: Uint8Array, dpi: number): Uint8Array {
  if (bytes.length < 18 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  if (bytes[2] !== 0xff || bytes[3] !== 0xe0) return bytes;
  const isJfif =
    bytes[6] === 0x4a && bytes[7] === 0x46 && bytes[8] === 0x49 && bytes[9] === 0x46 && bytes[10] === 0;
  if (!isJfif) return bytes;

  const out = new Uint8Array(bytes);
  out[13] = 1; // units: dots per inch
  out[14] = (dpi >> 8) & 0xff;
  out[15] = dpi & 0xff;
  out[16] = (dpi >> 8) & 0xff;
  out[17] = dpi & 0xff;
  return out;
}
