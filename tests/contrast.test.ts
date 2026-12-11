import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseTokenPairs } from '../src/lib/contrast';

describe('contrastRatio', () => {
  it('black on white is 21', () => expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1));
  it('same colour is 1', () => expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5));
  it('accepts 3-digit hex', () => expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 1));
  it('is symmetric', () => expect(contrastRatio('#1b4965', '#ffffff')).toBeCloseTo(contrastRatio('#ffffff', '#1b4965'), 8));
});

describe('token pairs', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const pairs = parseTokenPairs(css);
  it('declares at least one pair', () => expect(pairs.length).toBeGreaterThan(5));
  for (const p of pairs) {
    it(`${p.name} meets ${p.min}:1`, () => expect(contrastRatio(p.fg, p.bg)).toBeGreaterThanOrEqual(p.min));
  }
});
