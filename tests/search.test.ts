import { describe, expect, it } from 'vitest';
import { SEARCH_NAMES } from '../src/lib/seo';
import { buildSearchIndex, expandQuery, normalize, search, type SearchEntry } from '../src/lib/search';
import { loadSubsidies } from '../src/lib/load';

const e = (o: Partial<SearchEntry>): SearchEntry => ({
  type: 'subsidy', url: '/x/', id: 'x', name: 'x', agency: '', summary: '', category: 'other', counties: [], keywords: [], ...o,
});

describe('normalize', () => {
  it('lowercases, NFKC-folds and drops whitespace', () => {
    expect(normalize(' ＡＢ c ')).toBe('abc');
  });
});

describe('expandQuery', () => {
  it('adds synonyms for everyday words', () => {
    expect(expandQuery('生小孩').synonyms).toContain('生育');
    expect(expandQuery('房租').synonyms).toContain('租金');
  });
  it('returns no synonyms for unknown words', () => {
    expect(expandQuery('火星').synonyms).toEqual([]);
  });
});

describe('search', () => {
  const entries = [
    e({ id: 'a', name: '生育津貼', summary: '新生兒家庭' }),
    e({ id: 'b', name: '育兒補助', summary: '生育後每月發給' }),
    e({ id: 'c', name: '租金補貼', keywords: ['住宅與租屋'] }),
  ];
  it('ranks name matches above summary matches', () => {
    expect(search(entries, '生育').map((x) => x.id)).toEqual(['a', 'b']);
  });
  it('finds entries through synonyms', () => {
    expect(search(entries, '生小孩').map((x) => x.id)).toEqual(['a', 'b']);
    expect(search(entries, '房租').map((x) => x.id)).toEqual(['c']);
  });
  it('returns nothing for an empty or unmatched query', () => {
    expect(search(entries, '')).toEqual([]);
    expect(search(entries, '火星')).toEqual([]);
  });
  it('honours the limit', () => {
    expect(search(entries, '生育', 1)).toHaveLength(1);
  });
});

describe('buildSearchIndex', () => {
  it('maps loaded subsidies to entries with category and county keywords', () => {
    const idx = buildSearchIndex(loadSubsidies('tests/fixtures/site', '2026-12-10'));
    const rent = idx.find((x) => x.id === 'sample-rent')!;
    expect(rent.keywords).toContain('住宅與租屋');
    expect(rent.keywords).toContain('臺北市');
    expect(rent.counties).toEqual(['臺北市', '新北市']);
  });
});

describe('buildSearchIndex (search-name aliases)', () => {
  it('adds the common search name as a keyword so searching it finds the subsidy', () => {
    const idx = buildSearchIndex(loadSubsidies('data/subsidies', '2026-12-10'));
    for (const [id, alias] of Object.entries(SEARCH_NAMES)) {
      expect(idx.find((x) => x.id === id)!.keywords, id).toContain(alias);
    }
    // 長照服務 is in neither the name nor the summary: only the alias can find it.
    const ltc = idx.find((x) => x.id === 'long-term-care-services')!;
    expect(`${ltc.name}${ltc.summary}${ltc.agency}`).not.toContain('長照服務');
    expect(search(idx, '長照服務').map((x) => x.id)).toContain('long-term-care-services');
    const withoutAlias = idx.map((x) => ({ ...x, keywords: x.keywords.filter((k) => k !== SEARCH_NAMES[x.id]) }));
    expect(search(withoutAlias, '長照服務').map((x) => x.id)).not.toContain('long-term-care-services');
  });
  it('fixture entries without a search name keep only category and county keywords', () => {
    const idx = buildSearchIndex(loadSubsidies('tests/fixtures/site', '2026-12-10'));
    expect(idx.find((x) => x.id === 'sample-senior')!.keywords).toEqual(['長者照顧']);
  });
});

describe('guide search entries', () => {
  const base = { description: 'd', summary: ['s'], related: [] as string[] };
  const life = { ...base, slug: 'a', title: '租屋押金', region: '台灣', topic: 'housing' } as never;
  const trip = { ...base, slug: 'b', title: '日本退稅', region: '日本', topic: 'money' } as never;
  it('files life guides under their category, not under travel', () => {
    const [a] = buildSearchIndex([], [life], 'zh');
    expect(a.category).toBe('life');
    expect(a.keywords).toEqual(['生活', '居住與租屋', '租屋與居住']);
    expect(a.label).toBe('居住與租屋・租屋與居住');
    expect(a.keywords).not.toContain('出國');
  });
  it('keeps travel guides under their destination', () => {
    const [b] = buildSearchIndex([], [trip], 'zh');
    expect(b.category).toBe('travel');
    expect(b.keywords).toContain('出國');
  });
  it('finds a life guide by its category name', () => {
    expect(search(buildSearchIndex([], [life, trip], 'zh'), '居住').map((x) => x.id)).toEqual(['a']);
  });
  it('labels life guides in English', () => {
    expect(buildSearchIndex([], [life], 'en')[0].label).toBe('Housing and renting · Renting and housing');
  });
});
