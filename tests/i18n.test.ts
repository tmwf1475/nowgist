import { describe, expect, it } from 'vitest';
import { EN_PAGES_READY, altPath, jsonForScript, plural, switchTarget, fmt, formatMoney, htmlLang, t } from '../src/lib/i18n';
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

describe('plural', () => {
  it('singular only for exactly 1', () => {
    expect(plural(1, 'year', 'years')).toBe('year');
    expect(plural(0, 'year', 'years')).toBe('years');
    expect(plural(2, 'year', 'years')).toBe('years');
    expect(plural(1.5, 'day', 'days')).toBe('days');
    expect(plural(1, '日', '日')).toBe('日');
  });
});

describe('jsonForScript', () => {
  it('escapes script-breaking characters and round-trips', () => {
    const obj = { a: '</script><b>&amp;', b: 'x\u2028y\u2029z', c: ['中文', 1, null] };
    const out = jsonForScript(obj);
    expect(out).not.toMatch(/[<>&\u2028\u2029]/);
    expect(out).toContain('\\u003c/script\\u003e');
    expect(JSON.parse(out)).toEqual(obj);
  });
});

describe('formatMoney', () => {
  it('zh', () => expect(formatMoney(45000, 'zh')).toBe('45,000 元'));
  it('en', () => expect(formatMoney(45000, 'en')).toBe('NT$ 45,000'));
  it('caps decimals and trims trailing zeros when asked', () => {
    expect(formatMoney(18000.3, 'zh', 2)).toBe('18,000.3 元');
    expect(formatMoney(18000, 'en', 2)).toBe('NT$ 18,000');
    expect(formatMoney(23333.125, 'en', 2)).toBe('NT$ 23,333.13');
  });
});

describe('altPath', () => {
  it('home', () => { expect(altPath('/zh-tw/', 'en')).toBe('/en/'); });
  it('tools', () => expect(altPath('/zh-tw/tools/severance/', 'en')).toBe('/en/tools/severance/'));
  it('root is the Chinese home', () => {
    expect(altPath('/', 'en')).toBe('/en/');
    expect(altPath('/en/', 'zh')).toBe('/');
    expect(altPath('/zh-tw/', 'en')).toBe('/en/');
  });
  it('about and privacy have one page per language', () => {
    expect(altPath('/about/', 'en')).toBe('/en/about/');
    expect(altPath('/en/privacy/', 'zh')).toBe('/privacy/');
  });
  it('no counterpart', () => {
    expect(altPath('/zh-tw/nothing/', 'en')).toBeNull();
    expect(altPath('/zh-tw/tools/unknown/', 'en')).toBeNull();
  });
  it('data pages share their path across languages', () => {
    for (const rest of ['guides/', 'guides/x/', 'guides/destination/japan/', 'guides/topic/money/', 'subsidies/', 'subsidies/x/', 'category/family/', 'county/taipei/', 'plan/birth/', 'check/', 'search/', 'tools/birth-compare/']) {
      expect(altPath(`/zh-tw/${rest}`, 'en')).toBe(`/en/${rest}`);
      expect(altPath(`/en/${rest}`, 'zh')).toBe(`/zh-tw/${rest}`);
    }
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
  it('is enabled in production', () => expect(EN_PAGES_READY).toBe(true));
  it('uses the production flag for tool pages', () => expect(switchTarget('/zh-tw/tools/annual-leave/', 'zh', EN_PAGES_READY)).toEqual({ locale: 'en', href: '/en/tools/annual-leave/' }));
  it('null when not ready', () => expect(switchTarget('/zh-tw/tools/', 'zh', false)).toBeNull());
  it('the root switches to the English home', () => expect(switchTarget('/', 'zh', true)).toEqual({ locale: 'en', href: '/en/' }));
  it('counterpart when available', () => {
    expect(switchTarget('/zh-tw/tools/severance/', 'zh', true)).toEqual({ locale: 'en', href: '/en/tools/severance/' });
    expect(switchTarget('/en/', 'en', true)).toEqual({ locale: 'zh', href: '/' });
  });
  it('other-language home when no counterpart', () => {
    expect(switchTarget('/zh-tw/nothing/', 'zh', true)).toEqual({ locale: 'en', href: '/en/' });
    expect(switchTarget('/en/other/', 'en', true)).toEqual({ locale: 'zh', href: '/' });
  });
});
