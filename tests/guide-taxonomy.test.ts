import { describe, expect, it } from 'vitest';
import { loadGuides } from '../src/lib/guides';
import { DESTINATIONS, FEATURED_SLUGS, LIFE_TOPICS, META_MAX_CHARS, destinationOf, isLife, travelOnly, usedDestinations, lifeGroupOf, guideMetaDescription, hubPaths, moreLike, LIFE_GROUPS, usedLifeGroups, FEATURED_LIFE_GROUPS } from '../src/lib/guide-taxonomy';
import { buildSearchIndex, queryTerms, search } from '../src/lib/search';

const guides = loadGuides('data/guides');
const index = buildSearchIndex([], guides);
const found = (q: string) => search(index, q).map((h) => h.id);

describe('classification', () => {
  it('gives every published guide a topic and a listed region', () => {
    const listed = new Set(DESTINATIONS.flatMap((d) => d.regions));
    expect(guides.filter((g) => !g.topic).map((g) => g.slug)).toEqual([]);
    expect(travelOnly(guides).filter((g) => !listed.has(g.region)).map((g) => g.region)).toEqual([]);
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
    expect(found('日本 退稅')).toContain('japan-tax-free-refund');
    expect(found('日本 退稅')).not.toContain('japan-payment');
    expect(found('日本退稅')).toEqual(found('日本 退稅'));
  });
  it('understands everyday words', () => {
    expect(found('行充')).toContain('power-bank-on-planes');
    expect(found('泰國電子煙')).toContain('thailand-customs');
  });
  it('links guide hits to guide pages', () => {
    expect(search(index, '退稅')[0].url).toMatch(/^\/zh-tw\/guides\//);
  });
});

describe('further reading and descriptions', () => {
  it('suggests other guides from the same destination first', () => {
    const g = guides.find((x) => x.slug === 'suica-card')!;
    const more = moreLike(g, guides);
    expect(more.length).toBeGreaterThan(0);
    expect(destinationOf(more[0]!.region).id).toBe('japan');
    expect(more.map((x) => x.slug)).not.toContain(g.slug);
  });
  it('keeps meta descriptions within the limit', () => {
    for (const g of guides) expect([...guideMetaDescription(g)].length).toBeLessThanOrEqual(Math.max(META_MAX_CHARS, [...g.description].length));
  });
});

describe('life guides', () => {
  const trip = { slug: 'a', region: '日本', topic: 'money' as const, related: [] };
  const life = { slug: 'b', region: '台灣', topic: 'tax' as const, related: [] };
  const other = { slug: 'c', region: '台灣', topic: 'tax' as const, related: [] };
  it('separates life articles from travel', () => {
    expect([isLife(trip), isLife(life)]).toEqual([false, true]);
    expect(travelOnly([trip, life])).toEqual([trip]);
    expect(LIFE_TOPICS).toContain('holiday');
  });
  it('gives life articles no destination', () => {
    expect(usedDestinations([life])).toEqual([]);
    expect(hubPaths([life])).toEqual(['/zh-tw/life/', '/zh-tw/guides/topic/tax/']);
    expect(hubPaths([trip])).not.toContain('/zh-tw/life/');
  });
  it('suggests life articles by topic only', () => {
    const general = { slug: 'd', region: '通用', topic: 'money' as const, related: [] };
    expect(moreLike(life, [life, other, general])).toEqual([other]);
  });
});

describe('life categories', () => {
  it('puts every life topic in exactly one category', () => {
    const listed = LIFE_GROUPS.flatMap((g) => g.topics);
    expect([...listed].sort()).toEqual([...LIFE_TOPICS].sort());
  });
  it('drops categories and topics without articles', () => {
    expect(usedLifeGroups([{ topic: 'tax' }]).map((g) => [g.id, g.topics])).toEqual([['work-tax', ['tax']]]);
  });
  it('keeps the new domains in their own categories', () => {
    expect(usedLifeGroups([{ topic: 'housing' }, { topic: 'parenting' }, { topic: 'pets' }, { topic: 'senior' }, { topic: 'vehicle' }, { topic: 'tech' }, { topic: 'disaster' }, { topic: 'culture' }]).map((g) => g.id))
      .toEqual(['housing', 'parenting', 'family-pets', 'senior', 'vehicle', 'digital', 'safety', 'knowledge']);
  });
  it('names the category of a life guide', () => {
    expect(lifeGroupOf({ topic: 'pets' })?.id).toBe('family-pets');
    expect(lifeGroupOf({ topic: 'tech' })?.id).toBe('digital');
    expect(lifeGroupOf({ topic: 'entry' })).toBeUndefined();
  });
});

describe('featured life categories', () => {
  it('only names categories that exist', () => {
    const ids = LIFE_GROUPS.map((g) => g.id);
    for (const id of FEATURED_LIFE_GROUPS) expect(ids).toContain(id);
  });
});
