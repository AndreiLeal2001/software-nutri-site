export const MAX_IMAGE_BYTES = 900_000;
const MAX_SIDE = 4000;

export type JpegResult =
  { ok: true; width: number; height: number; bytes: Uint8Array } | { ok: false; message: string };

const fail = (message: string): JpegResult => ({ ok: false, message });
const INVALID = 'O arquivo não é uma imagem JPEG válida.';

const isFrame = (m: number) => m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m);
/** Frames and tables, plus JFIF (APP0), color profile (APP2) and Adobe color transform (APP14). */
const isNeeded = (m: number) =>
  (m >= 0xc0 && m <= 0xcf) || (m >= 0xda && m <= 0xdd) || [0xe0, 0xe2, 0xee].includes(m);

/** End of the compressed data that starts at `pos`: the next marker that is not a restart or stuffing. */
function scanEnd(bytes: Uint8Array, pos: number): number {
  let i = bytes.indexOf(0xff, pos);
  while (i !== -1 && i + 1 < bytes.length) {
    const next = bytes[i + 1] ?? 0;
    if (next !== 0 && next !== 0xff && !(next >= 0xd0 && next <= 0xd7)) return i;
    i = bytes.indexOf(0xff, i + (next === 0xff ? 1 : 2));
  }
  return -1;
}

/**
 * Validates an upload by content and returns a copy holding only what is needed to show the picture.
 * Everything else is dropped wherever it appears, including after the end of the image: EXIF and XMP
 * can carry location and personal data. The browser already redraws images, but some browsers add
 * their own EXIF block, and this must also hold if someone calls the API directly.
 */
export function cleanJpeg(bytes: Uint8Array): JpegResult {
  if (bytes.length > MAX_IMAGE_BYTES) return fail('A imagem é grande demais.');
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return fail(INVALID);

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  let size: { width: number; height: number } | null = null;
  let hasScan = false;
  let pos = 2;
  while (pos + 2 <= bytes.length && bytes[pos] === 0xff) {
    const marker = bytes[pos + 1] ?? 0;
    if (marker === 0xff) {
      pos += 1; // fill byte
      continue;
    }
    if (marker === 0xd9) {
      if (size === null || !hasScan) return fail(INVALID);
      kept.push(bytes.subarray(pos, pos + 2));
      return { ok: true, ...size, bytes: concat(kept) };
    }
    if (pos + 4 > bytes.length) break;
    const length = view.getUint16(pos + 2);
    let end = pos + 2 + length;
    if (length < 2 || end > bytes.length) break;
    if (isFrame(marker)) {
      if (length < 7) break;
      size = { height: view.getUint16(pos + 5), width: view.getUint16(pos + 7) };
      if (Object.values(size).some((side) => side < 1 || side > MAX_SIDE)) {
        return fail('As dimensões da imagem não são aceitas.');
      }
    }
    if (marker === 0xda) {
      hasScan = true;
      end = scanEnd(bytes, end);
      if (end === -1) break;
    }
    if (isNeeded(marker)) kept.push(bytes.subarray(pos, end));
    pos = end;
  }
  return fail(INVALID);
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
