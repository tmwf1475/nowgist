import { describe, expect, it } from 'vitest';
import { altPath, switchTarget, fmt, formatMoney, htmlLang, t } from '../src/lib/i18n';
import { en } from '../src/lib/i18n/en';
import { zh } from '../src/lib/i18n/zh';

const keys = (o: object, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? keys(v, `${p}${k}.`) : [`${p}${k}`]));

describe('strings', () => {
  it('zh and en have identical keys', () => expect(keys(en).sort()).toEqual(keys(zh).sort()));
  it('no empty strings', () => {
    for (const k of [...keys(en), ...keys(zh)]) expect(k).toBeTruthy();
    const empties = JSON.stringify([en, zh]).includes('""');
    expect(empties).toBe(false);
  });
  it('placeholders match between locales', () => {
    const flat = (o: object): Record<string, string> =>
      Object.fromEntries(keys(o).map((k) => [k, k.split('.').reduce((a: any, s) => a[s], o) as string]));
    const [a, b] = [flat(en), flat(zh)];
    for (const k of Object.keys(a)) {
      const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(ph(a[k]!), k).toEqual(ph(b[k]!));
    }
  });
});

describe('fmt', () => {
  it('replaces placeholders', () => expect(fmt('{a} and {b}', { a: 1, b: 'x' })).toBe('1 and x'));
  it('throws on missing variable', () => expect(() => fmt('{a}', {})).toThrow());
});

describe('formatMoney', () => {
  it('zh', () => expect(formatMoney(45000, 'zh')).toBe('45,000 元'));
  it('en', () => expect(formatMoney(45000, 'en')).toBe('NT$ 45,000'));
});

describe('altPath', () => {
  it('home', () => { expect(altPath('/zh-tw/', 'en')).toBe('/en/'); expect(altPath('/en/', 'zh')).toBe('/zh-tw/'); });
  it('tools', () => expect(altPath('/zh-tw/tools/severance/', 'en')).toBe('/en/tools/severance/'));
  it('shared pages', () => expect(altPath('/about/', 'en')).toBe('/about/'));
  it('no counterpart', () => {
    expect(altPath('/zh-tw/subsidies/x/', 'en')).toBeNull();
    expect(altPath('/zh-tw/tools/birth-compare/', 'en')).toBeNull();
  });
  it('en-only paths have no zh counterpart', () => expect(altPath('/en/other/', 'zh')).toBeNull());
  it('tools index and reverse', () => {
    expect(altPath('/zh-tw/tools/', 'en')).toBe('/en/tools/');
    expect(altPath('/en/tools/overtime/', 'zh')).toBe('/zh-tw/tools/overtime/');
  });
  it('htmlLang', () => { expect(htmlLang('zh')).toBe('zh-Hant-TW'); expect(htmlLang('en')).toBe('en'); });
  it('t returns strings', () => expect(t('en').nav.tools).toBeTruthy());
});

describe('switchTarget', () => {
  it('null when not ready', () => expect(switchTarget('/zh-tw/tools/', 'zh', false)).toBeNull());
  it('null on shared pages', () => expect(switchTarget('/about/', 'en', true)).toBeNull());
  it('counterpart when available', () => {
    expect(switchTarget('/zh-tw/tools/severance/', 'zh', true)).toEqual({ locale: 'en', href: '/en/tools/severance/' });
    expect(switchTarget('/en/', 'en', true)).toEqual({ locale: 'zh', href: '/zh-tw/' });
  });
  it('other-language home when no counterpart', () => {
    expect(switchTarget('/zh-tw/subsidies/x/', 'zh', true)).toEqual({ locale: 'en', href: '/en/' });
    expect(switchTarget('/en/other/', 'en', true)).toEqual({ locale: 'zh', href: '/zh-tw/' });
  });
});
