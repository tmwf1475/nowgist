import { describe, expect, it } from 'vitest';
import { COUNTIES } from '../src/lib/schema';
import { COUNTY_SLUGS, MAIN_CITIES, NAV, countyFromSlug } from '../src/lib/nav';

describe('county slugs', () => {
  it('covers every county with a unique ASCII slug', () => {
    const slugs = COUNTIES.map((c) => COUNTY_SLUGS[c]);
    expect(new Set(slugs).size).toBe(COUNTIES.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z-]+$/);
  });
  it('round-trips and rejects unknown slugs', () => {
    expect(countyFromSlug(COUNTY_SLUGS['臺北市'])).toBe('臺北市');
    expect(countyFromSlug('nope')).toBeNull();
    expect(countyFromSlug('constructor')).toBeNull();
  });
  it('lists six main cities', () => {
    expect(MAIN_CITIES).toHaveLength(6);
  });
});

describe('NAV', () => {
  it('has the five top-level items in order', () => {
    expect(NAV.map((n) => n.label)).toEqual(['資格審查', '補助查詢', '時事新聞', '娛樂消息', '關於']);
  });
  it('uses only ASCII, root-relative internal hrefs', () => {
    for (const item of NAV) for (const g of item.groups) for (const l of g.links) {
      if (!l.external) expect(l.href).toMatch(/^\/[A-Za-z0-9\-_/?=&#]*$/);
    }
  });
  it('marks news and entertainment as coming soon', () => {
    expect(NAV.find((n) => n.label === '時事新聞')!.soon).toBe(true);
    expect(NAV.find((n) => n.label === '娛樂消息')!.soon).toBe(true);
  });
});
