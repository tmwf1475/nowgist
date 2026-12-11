import { describe, expect, it } from 'vitest';
import { buildSearchIndex, expandQuery, normalize, search, type SearchEntry } from '../src/lib/search';
import { loadSubsidies } from '../src/lib/load';

const e = (o: Partial<SearchEntry>): SearchEntry => ({
  id: 'x', name: 'x', agency: '', summary: '', category: 'other', counties: [], keywords: [], ...o,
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
    const rent = idx.find((x) => x.id === 'central-rent-subsidy-300b')!;
    expect(rent.keywords).toContain('中央擴大租金補貼');
    expect(search(idx, '租金補貼').map((x) => x.id)).toContain('central-rent-subsidy-300b');
    expect(search(idx, '長照服務').map((x) => x.id)).toContain('long-term-care-services');
    expect(search(idx, '農職保')[0].id).toBe('farmer-occupational-accident-insurance');
  });
  it('fixture entries without a search name keep only category and county keywords', () => {
    const idx = buildSearchIndex(loadSubsidies('tests/fixtures/site', '2026-12-10'));
    expect(idx.find((x) => x.id === 'sample-senior')!.keywords).toEqual(['長者照顧']);
  });
});
