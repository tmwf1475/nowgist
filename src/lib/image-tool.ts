export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_SIDE = 16384;
export const MAX_INPUT_PIXELS = 100_000_000;

export type FileProblem = 'too-large' | 'not-image';

/** Checks the picked file's size and declared MIME type before any decoding. */
export function fileProblem(size: number, type: string): FileProblem | null {
  if (!/^image\//i.test(type)) return 'not-image';
  if (size > MAX_FILE_BYTES) return 'too-large';
  return null;
}

/** Original name without path or extension, safe as a download filename. */
export function safeBaseName(name: string, maxLen = 80): string {
  const last = name.split(/[\\/]/).pop() ?? '';
  const noExt = last.replace(/\.[^.]*$/, '');
  const cleaned = Array.from(noExt)
    .filter((c) => c.charCodeAt(0) >= 32 && !'<>:"|?*\u007f'.includes(c))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '');
  const cut = Array.from(cleaned).slice(0, maxLen).join('').trim();
  return cut || 'image';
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
