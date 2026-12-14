import { describe, expect, it } from 'vitest';
import { guideSchema } from '../src/lib/guide-schema';
import { loadGuides } from '../src/lib/guides';
import { homeSections } from '../src/lib/home-sections';
import { buildNav } from '../src/lib/nav';
import { sitemapPaths } from '../src/lib/sitemap';

const source = { id: 'a', name: 'A', url: 'https://example.gov/a', official: true, quotes: ['quoted text'] };
const guide = {
  slug: 'x', title: 'X', description: 'd'.repeat(30), region: '日本', checked: '2026-12-14',
  summary: ['一', '二'], sections: [{ heading: 'h', blocks: [{ type: 'p', text: 't', sources: ['a'] }] }], sources: [source],
};
const errors = (g: unknown) => guideSchema.safeParse(g).error?.issues.map((i) => i.message) ?? [];

describe('guide schema', () => {
  it('accepts a sourced guide', () => expect(errors(guide)).toEqual([]));
  it('rejects unknown and uncited sources', () => {
    expect(errors({ ...guide, sections: [{ heading: 'h', blocks: [{ type: 'p', text: 't', sources: ['b'] }] }] }))
      .toEqual(['unknown source id "b"', 'source "a" is never cited']);
  });
  it('requires an official source', () => {
    expect(errors({ ...guide, sources: [{ ...source, official: false }] })).toContain('at least one official source is required');
  });
  it('rejects uneven tables', () => {
    const t = { type: 'table', head: ['a', 'b'], rows: [['1']], sources: ['a'] };
    expect(errors({ ...guide, sections: [{ heading: 'h', blocks: [t] }] })).toEqual(['table in "h" has uneven rows']);
  });
});

describe('guides wiring', () => {
  const base = { subsidyCount: 1, closingCount: 0, recentCount: 0, planIds: [], toolCount: 1 };
  it('shows the section only when there are articles', () => {
    expect(homeSections(base)).not.toContain('travel');
    expect(homeSections({ ...base, guideCount: 1 })).toContain('travel');
    expect(buildNav([], 'zh').map((n) => n.label)).not.toContain('旅遊攻略');
    expect(buildNav([], 'zh', true).map((n) => n.label)).toContain('旅遊攻略');
    expect(sitemapPaths([], [])).not.toContain('/zh-tw/guides/');
    expect(sitemapPaths([], [], ['x'])).toEqual(expect.arrayContaining(['/zh-tw/guides/', '/zh-tw/guides/x/']));
  });
  it('loads every published guide', () => expect(() => loadGuides('data/guides')).not.toThrow());
});
