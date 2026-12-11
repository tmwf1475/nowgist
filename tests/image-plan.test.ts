import { describe, expect, it } from 'vitest';
import { cropRect, estimateSavings, extFor, fitWithin, mimeFor } from '../src/lib/image-plan';

describe('fitWithin', () => {
  it('keeps aspect and shrinks', () => {
    expect(fitWithin(4000, 3000, 1000, 1000)).toEqual({ w: 1000, h: 750 });
    expect(fitWithin(3000, 4000, 1000, 1000)).toEqual({ w: 750, h: 1000 });
  });
  it('never upscales', () => {
    expect(fitWithin(400, 300, 1000, 1000)).toEqual({ w: 400, h: 300 });
  });
  it('never returns 0', () => {
    expect(fitWithin(10000, 1, 100, 100)).toEqual({ w: 100, h: 1 });
  });
});

describe('cropRect', () => {
  it('centers a wide crop', () => {
    expect(cropRect(2000, 1000, 1)).toEqual({ x: 500, y: 0, w: 1000, h: 1000 });
  });
  it('centers a tall crop', () => {
    expect(cropRect(1000, 2000, 1)).toEqual({ x: 0, y: 500, w: 1000, h: 1000 });
  });
  it('same aspect is the full frame', () => {
    expect(cropRect(1600, 900, 16 / 9)).toEqual({ x: 0, y: 0, w: 1600, h: 900 });
  });
  it('4:3 from 1920x1080', () => {
    expect(cropRect(1920, 1080, 4 / 3)).toEqual({ x: 240, y: 0, w: 1440, h: 1080 });
  });
});

describe('format helpers', () => {
  it('mime and ext', () => {
    expect(mimeFor('jpeg')).toBe('image/jpeg');
    expect(mimeFor('png')).toBe('image/png');
    expect(mimeFor('webp')).toBe('image/webp');
    expect(extFor('jpeg')).toBe('jpg');
    expect(extFor('png')).toBe('png');
    expect(extFor('webp')).toBe('webp');
  });
});

describe('estimateSavings', () => {
  it('computes saved bytes and percent to 1 decimal', () => {
    expect(estimateSavings(1000, 250)).toEqual({ savedBytes: 750, percent: 75 });
    expect(estimateSavings(3, 2)).toEqual({ savedBytes: 1, percent: 33.3 });
  });
  it('0 percent when old is 0', () => {
    expect(estimateSavings(0, 10)).toEqual({ savedBytes: -10, percent: 0 });
  });
  it('negative when the file grew', () => {
    expect(estimateSavings(100, 150)).toEqual({ savedBytes: -50, percent: -50 });
  });
});
