import { describe, expect, it } from 'vitest';
import { ASPECTS, formatBytes, MAX_FILE_BYTES, fileProblem, inputTooBig, outputTooBig, parseMaxDim, safeBaseName } from '../src/lib/image-tool';

describe('fileProblem', () => {
  it('accepts images up to the limit', () => {
    expect(fileProblem(1000, 'image/png')).toBeNull();
    expect(fileProblem(MAX_FILE_BYTES, 'image/jpeg')).toBeNull();
  });
  it('rejects oversize and non-image', () => {
    expect(fileProblem(MAX_FILE_BYTES + 1, 'image/png')).toBe('too-large');
    expect(fileProblem(10, 'text/plain')).toBe('not-image');
    expect(fileProblem(10, '')).toBe('not-image');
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
  it('limits length by characters', () => {
    expect(Array.from(safeBaseName('長'.repeat(200) + '.png')).length).toBe(80);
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
