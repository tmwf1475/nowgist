import { describe, expect, it } from 'vitest';
import { guideTabTitle } from '../src/lib/guide-taxonomy';
import { loadGuides } from '../src/lib/guides';

describe('guideTabTitle', () => {
  it('keeps the part before the first colon', () => {
    expect(guideTabTitle({ title: '澳洲 ETA：用手機申請' })).toBe('澳洲 ETA | NowGist');
    expect(guideTabTitle({ title: 'Australia ETA: apply by phone' }, 'en')).toBe('Australia ETA | NowGist');
  });
  it('keeps a question mark', () => {
    expect(guideTabTitle({ title: '買預售屋要注意什麼？定型化契約、紅單' })).toBe('買預售屋要注意什麼？ | NowGist');
  });
  it('uses a title without a break, or with a very short lead, whole', () => {
    expect(guideTabTitle({ title: '日本退稅完整攻略' })).toBe('日本退稅完整攻略 | NowGist');
    expect(guideTabTitle({ title: '日本：退稅' })).toBe('日本：退稅 | NowGist');
  });
  it('every real guide keeps a unique tab title', () => {
    const t = loadGuides().map((g) => guideTabTitle(g));
    expect(new Set(t).size).toBe(t.length);
  });
  it('every real guide tab title stays short', () => {
    for (const g of loadGuides()) expect([...guideTabTitle(g)].length, g.slug).toBeLessThanOrEqual(40);
  });
});
