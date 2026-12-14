import { describe, expect, it } from 'vitest';
import { ASPECTS, formatBytes, readDimensions, MAX_FILE_BYTES, fileProblem, inputTooBig, outputTooBig, parseMaxDim, safeBaseName } from '../src/lib/image-tool';

describe('fileProblem', () => {
  it('accepts images up to the limit', () => {
    expect(fileProblem('a.png', 1000, 'image/png')).toBeNull();
    expect(fileProblem('a.jpg', MAX_FILE_BYTES, 'image/jpeg')).toBeNull();
  });
  it('rejects oversize and non-image', () => {
    expect(fileProblem('a.png', MAX_FILE_BYTES + 1, 'image/png')).toBe('too-large');
    expect(fileProblem('a.txt', 10, 'text/plain')).toBe('not-image');
    expect(fileProblem('a.txt', 10, '')).toBe('not-image');
    expect(fileProblem('noext', 10, '')).toBe('not-image');
  });
  it('tries to decode known extensions when the MIME type is empty', () => {
    for (const e of ['png', 'jpg', 'JPEG', 'webp', 'gif', 'bmp', 'avif', 'heic']) expect(fileProblem(`x.${e}`, 10, '')).toBeNull();
    expect(fileProblem('x.png', MAX_FILE_BYTES + 1, '')).toBe('too-large');
  });
  it('rejects SVG', () => {
    expect(fileProblem('a.svg', 10, 'image/svg+xml')).toBe('svg');
    expect(fileProblem('a.svg', 10, '')).toBe('svg');
  });
});

describe('safeBaseName', () => {
  it('strips extension and path', () => {
    expect(safeBaseName('photo.final.PNG')).toBe('photo.final');
    expect(safeBaseName('..\\..\\evil/../a b.png')).toBe('a b');
    expect(safeBaseName('C:\\x\\y.jpg')).toBe('y');
  });
  it('removes reserved characters and falls back', () => {
    expect(safeBaseName('a<b>:"c|?*.png')).toBe('abc');
    expect(safeBaseName('.png')).toBe('image');
    expect(safeBaseName('')).toBe('image');
    expect(safeBaseName('...hidden.png')).toBe('hidden');
  });
  it('strips zero-width characters', () => {
    expect(safeBaseName('a\u200bb\u200c\u200dc\ufeff.png')).toBe('abc');
    expect(safeBaseName('\u200b\ufeff.png')).toBe('image');
  });
  it('limits length by characters', () => {
    expect(Array.from(safeBaseName('長'.repeat(200) + '.png')).length).toBe(80);
  });
});

describe('safeBaseName edge cases', () => {
  it('keeps documented behaviour', () => {
    expect(safeBaseName('..png')).toBe('image');
    expect(safeBaseName('x/y\\z.png')).toBe('z');
    expect(safeBaseName('.hidden.png')).toBe('hidden');
  });
  it('strips trailing dots and spaces', () => {
    expect(safeBaseName('abc. . .png')).toBe('abc');
    expect(safeBaseName('abc  .png')).toBe('abc');
  });
  it('strips bidi and control characters', () => {
    expect(safeBaseName('a\u202Eb\u2066c\u200Ed\u0001e.png')).toBe('abcde');
  });
  it('handles Windows reserved names', () => {
    for (const n of ['CON.png', 'con', 'Prn.jpg', 'AUX.png', 'nul.webp', 'COM1.png', 'lpt9.png', 'con.tar.png']) expect(safeBaseName(n)).toBe('image');
    expect(safeBaseName('console.png')).toBe('console');
    expect(safeBaseName('com10.png')).toBe('com10');
  });
});

const u8 = (...n: number[]) => new Uint8Array(n);
const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (s: string) => Array.from(s).map((c) => c.charCodeAt(0));

describe('readDimensions', () => {
  it('reads PNG IHDR', () => {
    const b = u8(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, ...ascii('IHDR'), ...be32(30000), ...be32(20000), 8, 6);
    expect(readDimensions(b)).toEqual({ w: 30000, h: 20000 });
  });
  it('reads JPEG SOF0 after other segments', () => {
    const b = u8(0xff, 0xd8, 0xff, 0xe1, 0, 6, 1, 2, 3, 4, 0xff, 0xc0, 0, 17, 8, 0x12, 0x34, 0x56, 0x78, 3);
    expect(readDimensions(b)).toEqual({ w: 0x5678, h: 0x1234 });
  });
  it('skips DHT (C4) and reads progressive SOF2', () => {
    const b = u8(0xff, 0xd8, 0xff, 0xc4, 0, 4, 0, 0, 0xff, 0xc2, 0, 17, 8, 0, 10, 0, 20, 3);
    expect(readDimensions(b)).toEqual({ w: 20, h: 10 });
  });
  it('rejects malformed JPEG lengths and truncation', () => {
    expect(readDimensions(u8(0xff, 0xd8, 0xff, 0xe1, 0, 0, 0, 0))).toBeNull();
    expect(readDimensions(u8(0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 0, 0))).toBeNull();
    expect(readDimensions(u8(0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0))).toBeNull();
    expect(readDimensions(u8(0xff, 0xd8))).toBeNull();
  });
  it('reads GIF', () => {
    expect(readDimensions(u8(...ascii('GIF89a'), 0x2c, 0x01, 0x90, 0x01, 0, 0))).toEqual({ w: 300, h: 400 });
  });
  it('reads WebP VP8, VP8L and VP8X', () => {
    const head = [...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBP')];
    const vp8 = u8(...head, ...ascii('VP8 '), 0, 0, 0, 0, 0, 0, 0, 0x9d, 0x01, 0x2a, 0x40, 0x01, 0xf0, 0x00);
    expect(readDimensions(vp8)).toEqual({ w: 320, h: 240 });
    // VP8L: width-1 = 99 (14 bits), height-1 = 49 (14 bits)
    const bits = 99 | (49 << 14);
    const vp8l = u8(...head, ...ascii('VP8L'), 0, 0, 0, 0, 0x2f, bits & 255, (bits >> 8) & 255, (bits >> 16) & 255, (bits >> 24) & 255);
    expect(readDimensions(vp8l)).toEqual({ w: 100, h: 50 });
    const vp8x = u8(...head, ...ascii('VP8X'), 10, 0, 0, 0, 0, 0, 0, 0, 0x0f, 0x27, 0, 0x1f, 0x4e, 0);
    expect(readDimensions(vp8x)).toEqual({ w: 10000, h: 20000 });
  });
  it('returns null for unknown or truncated data', () => {
    expect(readDimensions(u8())).toBeNull();
    expect(readDimensions(u8(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24))).toBeNull();
    expect(readDimensions(u8(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, ...ascii('IHDR'), 0, 0))).toBeNull();
    expect(readDimensions(u8(...ascii('GIF89a'), 1))).toBeNull();
    expect(readDimensions(u8(...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBP'), ...ascii('VP8 '), 0))).toBeNull();
  });
  it('returns null for zero dimensions', () => {
    expect(readDimensions(u8(...ascii('GIF89a'), 0, 0, 0, 0))).toBeNull();
  });
});

describe('parseMaxDim', () => {
  it('blank means no limit', () => {
    expect(parseMaxDim('  ')).toEqual({ ok: true, value: null });
  });
  it('accepts positive integers up to 16384', () => {
    expect(parseMaxDim('100')).toEqual({ ok: true, value: 100 });
    expect(parseMaxDim('16384')).toEqual({ ok: true, value: 16384 });
  });
  it('rejects the rest', () => {
    for (const v of ['0', '-5', '1.5', 'abc', '16385', '1e3']) expect(parseMaxDim(v)).toEqual({ ok: false });
  });
});

describe('pixel limits', () => {
  it('flags huge input and output', () => {
    expect(inputTooBig(10000, 10000)).toBe(false);
    expect(inputTooBig(10001, 10000)).toBe(true);
    expect(outputTooBig(16384, 100)).toBe(false);
    expect(outputTooBig(16385, 100)).toBe(true);
  });
  it('has the aspect table', () => {
    expect(ASPECTS['16:9']).toBeCloseTo(1.7778, 3);
  });
});

describe('formatBytes', () => {
  it('formats units', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
    expect(formatBytes(-2048)).toBe('2 KB');
  });
});
