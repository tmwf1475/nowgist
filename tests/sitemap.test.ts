import { describe, expect, it } from 'vitest';
import { sitemapPaths, sitemapXml } from '../src/lib/sitemap';
import { toolHref, TOOLS } from '../src/lib/tools';

const NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';

describe('sitemapXml', () => {
  it('builds absolute URLs from paths and keeps trailing slashes', () => {
    const xml = sitemapXml(['/about/'], 'https://example.test');
    expect(xml).toContain('<loc>https://example.test/about/</loc>');
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain(`<urlset xmlns="${NS}">`);
  });
  it('works with a site that has a trailing slash', () => {
    expect(sitemapXml(['/a/'], 'https://example.test/')).toContain('<loc>https://example.test/a/</loc>');
  });
  it('escapes & < > in URLs', () => {
    expect(sitemapXml(['/a&b/'], 'https://example.test')).toContain('/a&amp;b/');
    expect(sitemapXml(['/x/?q=1&r=<2>'], 'https://example.test')).toContain('?q=1&amp;r=%3C2%3E');
    expect(sitemapXml(['/x/?q=1&r=2'], 'https://example.test')).toContain('?q=1&amp;r=2');
  });
  it('de-duplicates and sorts', () => {
    const xml = sitemapXml(['/b/', '/a/', '/b/'], 'https://example.test');
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual(['https://example.test/a/', 'https://example.test/b/']);
  });
  it('gives a valid empty urlset for []', () => {
    const xml = sitemapXml([], 'https://example.test');
    expect(xml).toContain(`<urlset xmlns="${NS}">`);
    expect(xml).toContain('</urlset>');
    expect(xml).not.toContain('<url>');
  });
});

describe('sitemapPaths', () => {
  const sub = (id: string, category: string, counties?: string[]) => ({ id, category, eligibility: { counties } }) as never;
  const subs = [sub('s1', 'family', ['臺北市']), sub('s2', 'family')];

  it('includes fixed pages, subsidies, tools and non-empty category/county pages only', () => {
    const p = sitemapPaths(subs, ['birth', 'laid-off']);
    for (const x of ['/', '/about/', '/privacy/', '/zh-tw/', '/en/', '/zh-tw/subsidies/', '/zh-tw/subsidies/s1/', '/zh-tw/subsidies/s2/', '/zh-tw/plan/birth/', '/zh-tw/plan/laid-off/', '/zh-tw/tools/', '/en/tools/', '/zh-tw/tools/birth-compare/', '/zh-tw/category/family/', '/zh-tw/county/taipei/']) expect(p).toContain(x);
    expect(p).not.toContain('/zh-tw/county/taoyuan/');
    expect(p.some((x) => x.startsWith('/zh-tw/category/') && x !== '/zh-tw/category/family/')).toBe(false);
    for (const x of TOOLS) {
      for (const l of x.locales) expect(p).toContain(toolHref(x.id, l));
    }
  });
  it('excludes search, check and 404; lists only existing plans', () => {
    const p = sitemapPaths(subs, []);
    expect(p.some((x) => /search|check|404/.test(x))).toBe(false);
    expect(p.some((x) => x.includes('/plan/'))).toBe(false);
  });
});
