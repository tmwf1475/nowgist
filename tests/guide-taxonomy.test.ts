import { describe, expect, it } from 'vitest';
import { loadGuides } from '../src/lib/guides';
import { DESTINATIONS, FEATURED_SLUGS, META_MAX_CHARS, destinationOf, guideMetaDescription, hubPaths, moreLike } from '../src/lib/guide-taxonomy';
import { buildSearchIndex, queryTerms, search } from '../src/lib/search';

const guides = loadGuides('data/guides');
const index = buildSearchIndex([], guides);
const found = (q: string) => search(index, q).map((h) => h.id);

describe('classification', () => {
  it('gives every published guide a topic and a listed region', () => {
    const listed = new Set(DESTINATIONS.flatMap((d) => d.regions));
    expect(guides.filter((g) => !g.topic).map((g) => g.slug)).toEqual([]);
    expect(guides.filter((g) => !listed.has(g.region)).map((g) => g.region)).toEqual([]);
  });
  it('falls back to the general group for an unknown region', () => {
    expect(destinationOf('火星').id).toBe('general');
  });
  it('features only guides that exist and builds no empty hub', () => {
    const slugs = new Set(guides.map((g) => g.slug));
    expect(FEATURED_SLUGS.filter((s) => !slugs.has(s))).toEqual([]);
    expect(hubPaths([])).toEqual([]);
  });
});

describe('travel search', () => {
  it('matches a place and a subject, with or without a space', () => {
    expect(queryTerms('日本退稅')).toEqual(['日本', '退稅']);
    expect(found('日本 退稅')).toContain('japan-tax-refund-kiosk');
    expect(found('日本 退稅')).not.toContain('japan-atm');
    expect(found('日本退稅')).toEqual(found('日本 退稅'));
  });
  it('understands everyday words', () => {
    expect(found('行充')).toContain('power-bank-on-planes');
    expect(found('泰國電子煙')).toContain('thailand-e-cigarette');
  });
  it('links guide hits to guide pages', () => {
    expect(search(index, '退稅')[0].url).toMatch(/^\/zh-tw\/guides\//);
  });
});

describe('further reading and descriptions', () => {
  it('suggests other guides from the same destination first', () => {
    const g = guides.find((x) => x.slug === 'japan-taxi')!;
    const more = moreLike(g, guides);
    expect(more.length).toBeGreaterThan(0);
    expect(more.every((x) => destinationOf(x.region).id === 'japan')).toBe(true);
    expect(more.map((x) => x.slug)).not.toContain(g.slug);
  });
  it('keeps meta descriptions within the limit', () => {
    for (const g of guides) expect([...guideMetaDescription(g)].length).toBeLessThanOrEqual(Math.max(META_MAX_CHARS, [...g.description].length));
  });
});
