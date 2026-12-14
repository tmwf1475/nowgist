import { describe, expect, it } from 'vitest';
import qrcode from 'qrcode-generator';
import { QR_MAX_CHARS, matrixToPath, matrixToRects, qrMatrix } from '../src/lib/qr';

const same = (a: boolean[][], b: boolean[][]) => a.length === b.length && a.every((r, i) => r.every((v, j) => v === b[i]![j]));

describe('qrMatrix', () => {
  it('returns a square grid', () => {
    const m = qrMatrix('https://example.test/', 'M')!;
    expect(m.length).toBeGreaterThanOrEqual(21);
    for (const row of m) expect(row.length).toBe(m.length);
  });
  it('draws the top-left finder pattern', () => {
    const m = qrMatrix('hello', 'L')!;
    for (let i = 0; i < 7; i++) {
      expect(m[0]![i]).toBe(true); expect(m[6]![i]).toBe(true);
      expect(m[i]![0]).toBe(true); expect(m[i]![6]).toBe(true);
    }
    for (let i = 1; i < 6; i++) {
      expect(m[1]![i]).toBe(false); expect(m[5]![i]).toBe(false);
      expect(m[i]![1]).toBe(false); expect(m[i]![5]).toBe(false);
    }
    for (let r = 2; r < 5; r++) for (let c = 2; c < 5; c++) expect(m[r]![c]).toBe(true);
  });
  it('differs for different text and is deterministic', () => {
    expect(same(qrMatrix('abc', 'M')!, qrMatrix('abd', 'M')!)).toBe(false);
    expect(same(qrMatrix('abc', 'M')!, qrMatrix('abc', 'M')!)).toBe(true);
  });
  it('differs between L and H, and H is at least as large', () => {
    const l = qrMatrix('https://example.test/some/path', 'L')!;
    const h = qrMatrix('https://example.test/some/path', 'H')!;
    expect(h.length).toBeGreaterThanOrEqual(l.length);
    expect(same(l, h)).toBe(false);
  });
  it('encodes Chinese text and emoji as UTF-8 bytes', () => {
    const text = '你好，世界';
    const m = qrMatrix(text, 'M')!;
    expect(m).not.toBeNull();
    // Reference: feed the UTF-8 bytes (one char per byte) through the library's default byte mapping.
    const bytes = String.fromCharCode(...new TextEncoder().encode(text));
    const ref = qrcode(0, 'M');
    ref.addData(bytes);
    ref.make();
    const n = ref.getModuleCount();
    const refM = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ref.isDark(r, c)));
    expect(same(m, refM)).toBe(true);
    expect(qrMatrix('😀', 'L')).not.toBeNull();
    const emojiBytes = String.fromCharCode(...new TextEncoder().encode('😀'));
    const r2 = qrcode(0, 'L'); r2.addData(emojiBytes); r2.make();
    expect(qrMatrix('😀', 'L')!.length).toBe(r2.getModuleCount());
  });
  it('returns null for empty or too long text', () => {
    expect(qrMatrix('', 'M')).toBeNull();
    expect(qrMatrix('a'.repeat(QR_MAX_CHARS + 1), 'L')).toBeNull();
    expect(qrMatrix('a'.repeat(QR_MAX_CHARS), 'L')).not.toBeNull();
  });
  it('returns null instead of throwing when the data overflows the level', () => {
    // Version 40 holds 1273 bytes at H: 1000 ASCII chars fit, but 500 Han chars (1500 UTF-8 bytes) do not.
    expect(qrMatrix('a'.repeat(900), 'H')).not.toBeNull();
    expect(qrMatrix('你'.repeat(500), 'H')).toBeNull();
    expect(qrMatrix('你'.repeat(500), 'L')).not.toBeNull();
    expect(qrMatrix('你'.repeat(1000), 'L')).toBeNull();
  });
  it('does not leak the UTF-8 override to the library default', () => {
    qrMatrix('x', 'L');
    expect(qrcode.stringToBytes('é')).toEqual([0xe9]);
  });
});

describe('matrixToRects / matrixToPath', () => {
  const grid = (m: boolean[][]) => m.map((r) => r.map(() => false));
  it('coalesces horizontal runs', () => {
    expect(matrixToRects([[true, true, false, true], [false, false, false, false]])).toEqual([
      { x: 0, y: 0, w: 2, h: 1 }, { x: 3, y: 0, w: 1, h: 1 },
    ]);
  });
  it('round-trips through the path string', () => {
    const m = qrMatrix('https://example.test/路徑', 'Q')!;
    const out = grid(m);
    const path = matrixToPath(m);
    const re = /M (\d+) (\d+) h (\d+) v 1 h -\1 z|M (\d+) (\d+) h (\d+) v 1 h -(\d+) z/g;
    let count = 0;
    for (const x of path.matchAll(re)) {
      const [px, py, w] = [Number(x[4] ?? x[1]), Number(x[5] ?? x[2]), Number(x[6] ?? x[3])];
      for (let i = 0; i < w; i++) out[py]![px + i] = true;
      count++;
    }
    expect(count).toBe(matrixToRects(m).length);
    expect(same(out, m)).toBe(true);
  });
  it('gives an empty path for an empty grid', () => {
    expect(matrixToPath([[false]])).toBe('');
  });
});
