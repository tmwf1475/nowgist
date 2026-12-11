import { describe, expect, it } from 'vitest';
import { ceToRoc, formatRoc, rocToCe } from '../src/lib/roc';

describe('roc', () => {
  it('converts years', () => {
    expect(rocToCe(115)).toBe(2026);
    expect(ceToRoc(2026)).toBe(115);
    expect(ceToRoc(1912)).toBe(1);
  });
  it('formats ISO dates', () => {
    expect(formatRoc('2026-12-10')).toEqual({
      ok: true,
      zh: '民國 115 年 12 月 10 日',
      en: 'ROC 115-12-10',
    });
    expect(formatRoc('1912-01-01')).toEqual({ ok: true, zh: '民國 1 年 1 月 1 日', en: 'ROC 1-01-01' });
  });
  it('rejects pre-1912 and invalid dates', () => {
    expect(formatRoc('1911-12-31').ok).toBe(false);
    expect(formatRoc('2026-02-30').ok).toBe(false);
    expect(formatRoc('abc').ok).toBe(false);
    expect(formatRoc('1911-12-31')).toMatchObject({ ok: false, reason: 'before-roc' });
    expect(formatRoc('2026-02-30')).toMatchObject({ ok: false, reason: 'invalid' });
  });
  it('ceToRoc returns null before 1912', () => {
    expect(ceToRoc(1911)).toBeNull();
    expect(ceToRoc(1912.5)).toBeNull();
    expect(ceToRoc(NaN)).toBeNull();
  });
});
