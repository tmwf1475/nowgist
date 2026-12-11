import qrcode from 'qrcode-generator';

export type QrLevel = 'L' | 'M' | 'Q' | 'H';
export const QR_MAX_CHARS = 1000;

/** The library's default maps each UTF-16 unit to one byte (losing Han text); encode as UTF-8 instead. */
const utf8Bytes = (s: string): number[] => Array.from(new TextEncoder().encode(s));

/** Dark/light module grid, or null for empty text, text over QR_MAX_CHARS, or data too long for the level. */
export function qrMatrix(text: string, level: QrLevel): boolean[][] | null {
  if (text === '' || Array.from(text).length > QR_MAX_CHARS) return null;
  const original = qrcode.stringToBytes;
  qrcode.stringToBytes = utf8Bytes;
  try {
    const qr = qrcode(0, level);
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
  } catch {
    return null; // the library throws a string when the data does not fit the level
  } finally {
    qrcode.stringToBytes = original;
  }
}

export interface QrRect { x: number; y: number; w: number; h: number }

/** Horizontal runs of dark modules, one unit tall. */
export function matrixToRects(matrix: boolean[][]): QrRect[] {
  const rects: QrRect[] = [];
  matrix.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) { x++; continue; }
      const start = x;
      while (x < row.length && row[x]) x++;
      rects.push({ x: start, y, w: x - start, h: 1 });
    }
  });
  return rects;
}

/** SVG path data (module units) for the dark modules. */
export function matrixToPath(matrix: boolean[][]): string {
  return matrixToRects(matrix).map((r) => `M ${r.x} ${r.y} h ${r.w} v 1 h -${r.w} z`).join(' ');
}
