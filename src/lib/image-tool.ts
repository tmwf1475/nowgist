export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_SIDE = 16384;
export const MAX_INPUT_PIXELS = 100_000_000;

export type FileProblem = 'too-large' | 'not-image' | 'svg';

const DECODABLE_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif', 'heic']);
const extOf = (name: string) => (/\.([^.\\/]+)$/.exec(name)?.[1] ?? '').toLowerCase();

/** Checks the picked file's name, size and declared MIME type before any decoding. */
export function fileProblem(name: string, size: number, type: string): FileProblem | null {
  const ext = extOf(name);
  const mime = type.toLowerCase();
  if (mime === 'image/svg+xml' || (mime === '' && ext === 'svg')) return 'svg';
  if (mime === '' ? !DECODABLE_EXT.has(ext) : !mime.startsWith('image/')) return 'not-image';
  if (size > MAX_FILE_BYTES) return 'too-large';
  return null;
}

const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const BAD_CHARS = /[\u0000-\u001f\u007f-\u009f\u200b-\u200d\ufeff‎‏‪-‮⁦-⁩<>:"|?*]/g;

/** Original name without path or extension, safe as a download filename. */
export function safeBaseName(name: string, maxLen = 80): string {
  const last = name.split(/[\\/]/).pop() ?? '';
  const tidy = (x: string) => x.replace(/\s+/g, ' ').replace(/^[.\s]+/, '').replace(/[.\s]+$/, '');
  const cleaned = tidy(last.replace(/\.[^.]*$/, '').replace(BAD_CHARS, ''));
  const cut = tidy(Array.from(cleaned).slice(0, maxLen).join(''));
  if (!cut || RESERVED.test(cut.split('.')[0]!)) return 'image';
  return cut;
}

export type DimParse = { ok: true; value: number | null } | { ok: false };

/** Blank = no limit (null). Otherwise a positive integer no larger than MAX_SIDE. */
export function parseMaxDim(raw: string): DimParse {
  const s = raw.trim();
  if (s === '') return { ok: true, value: null };
  if (!/^\d+$/.test(s)) return { ok: false };
  const n = Number(s);
  return n >= 1 && n <= MAX_SIDE ? { ok: true, value: n } : { ok: false };
}

export function inputTooBig(w: number, h: number): boolean {
  return w * h > MAX_INPUT_PIXELS;
}

export function outputTooBig(w: number, h: number): boolean {
  return w > MAX_SIDE || h > MAX_SIDE;
}

export const ASPECTS: Record<string, number> = { '1:1': 1, '4:3': 4 / 3, '3:4': 3 / 4, '16:9': 16 / 9, '9:16': 9 / 16 };

/** Human-readable size using 1024-based units, e.g. 1536 -> "1.5 KB". */
export function formatBytes(n: number): string {
  const abs = Math.abs(n);
  const f = (v: number) => String(Math.round(v * 10) / 10);
  if (abs < 1024) return `${abs} B`;
  if (abs < 1024 * 1024) return `${f(abs / 1024)} KB`;
  return `${f(abs / 1024 / 1024)} MB`;
}

const SOF_MARKERS = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;

/** Reads width and height from the header bytes only (PNG, JPEG, WebP, GIF). Null if unknown or truncated. */
export function readDimensions(b: Uint8Array): { w: number; h: number } | null {
  const ok = (w: number, h: number) => (w > 0 && h > 0 ? { w, h } : null);
  const ascii = (at: number, s: string) => b.length >= at + s.length && Array.from(s).every((c, i) => b[at + i] === c.charCodeAt(0));
  const u32be = (at: number) => ((b[at]! * 2 ** 24) + (b[at + 1]! << 16) + (b[at + 2]! << 8) + b[at + 3]!);
  const u16be = (at: number) => (b[at]! << 8) | b[at + 1]!;
  const u16le = (at: number) => b[at]! | (b[at + 1]! << 8);
  const u24le = (at: number) => b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16);
  if (b.length >= 24 && b[0] === 0x89 && ascii(1, 'PNG') && ascii(12, 'IHDR')) return ok(u32be(16), u32be(20));
  if (ascii(0, 'GIF8')) return b.length >= 10 ? ok(u16le(6), u16le(8)) : null;
  if (ascii(0, 'RIFF') && ascii(8, 'WEBP')) {
    if (ascii(12, 'VP8X') && b.length >= 30) return ok(u24le(24) + 1, u24le(27) + 1);
    if (ascii(12, 'VP8L') && b.length >= 25 && b[20] === 0x2f) {
      const bits = (b[21]! | (b[22]! << 8) | (b[23]! << 16) | (b[24]! * 2 ** 24)) >>> 0;
      return ok((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
    }
    if (ascii(12, 'VP8 ') && b.length >= 30 && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) return ok(u16le(26) & 0x3fff, u16le(28) & 0x3fff);
    return null;
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 3 < b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1]!;
      if (m === 0xff) { i += 1; continue; }
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }
      if (m === 0xd9 || m === 0xda) return null;
      const len = u16be(i + 2);
      if (len < 2) return null;
      if (SOF_MARKERS(m)) return len >= 8 && i + 8 < b.length ? ok(u16be(i + 7), u16be(i + 5)) : null;
      i += 2 + len;
    }
  }
  return null;
}
