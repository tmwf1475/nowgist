import { describe, expect, it } from 'vitest';
import { guideTabTitle } from '../src/lib/guide-taxonomy';
import { loadGuides } from '../src/lib/guides';

describe('guideTabTitle', () => {
  it('adds the check year when the title has none', () => {
    expect(guideTabTitle({ title: '澳洲 ETA：用手機申請', checked: '2026-12-14' })).toBe('澳洲 ETA：用手機申請（2026） | NowGist');
  });
  it('writes the year in English style on the English site', () => {
    expect(guideTabTitle({ title: 'Australia ETA', checked: '2026-12-14' }, 'en')).toBe('Australia ETA (2026) | NowGist');
  });
  it('leaves a title that already names a year', () => {
    expect(guideTabTitle({ title: '日本退稅新制：2026/11/1 起先付含稅價', checked: '2026-12-14' })).toBe('日本退稅新制：2026/11/1 起先付含稅價 | NowGist');
  });
  it('does not push a long title past one search-result line', () => {
    const long = '很'.repeat(27);
    expect(guideTabTitle({ title: long, checked: '2026-12-14' })).toBe(`${long} | NowGist`);
  });
  it('every real guide keeps a unique tab title', () => {
    const t = loadGuides().map((g) => guideTabTitle(g));
    expect(new Set(t).size).toBe(t.length);
  });
});
