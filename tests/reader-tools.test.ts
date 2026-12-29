import { describe, expect, it } from 'vitest';
import { toolEntries, nextSteps } from '../src/lib/reader-tools';
import { search } from '../src/lib/search';
import { moreLike } from '../src/lib/guide-taxonomy';

describe('reader actions', () => {
  it('finds calculators, planners and subsidy checks in both locales', () => {
    const zh = toolEntries('zh', ['birth','laid-off']);
    expect(new Set(zh.map(x=>x.url)).size).toBe(28);
    expect(search(zh,'日本退稅試算')[0]?.url).toBe('/zh-tw/tools/japan-refund/');
    expect(search(zh,'台灣步道篩選')[0]?.url).toBe('/zh-tw/tools/trail-finder/');
    expect(search(zh,'台灣好行路線比較')[0]?.url).toBe('/zh-tw/tools/shuttle-compare/');
    for (const [q, path] of [['失業給付試算','tools/unemployment-benefit'],['六都生育補助比較','tools/birth-compare'],['被資遣','plan/laid-off'],['查補助','check']] as const)
      expect(search(zh,q)[0]?.url).toBe(`/zh-tw/${path}/`);
    expect(search(toolEntries('en',['birth']), 'newborn')[0]?.url).toBe('/en/plan/birth/');
    expect(toolEntries('en',[]).some(x=>x.url.includes('/plan/'))).toBe(false);
    expect(nextSteps('newborn-checklist')).toContain('birth');
    expect(nextSteps('severance-pay-how-to')).toContain('laid-off');
  });
  it('connects island routes without recommending unrelated places', () => {
    const guides = ['matsu-121','kinmen-85','matsu-122','alishan'].map(slug => ({slug,region:'台灣景點',topic:'local' as const,related:[]}));
    expect(moreLike(guides[0]!,guides)).toEqual([guides[2]]);
  });
});
