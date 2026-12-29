import { describe, it, expect } from 'vitest';
import { benefitMatches, matchesTopic, scenarioTopic } from '../src/lib/benefit-matches';
import { subsidiesFor, guidesFor } from '../src/lib/localized';
import { buildProfile } from '../src/lib/profile';
import { shuttleRoutes } from '../src/lib/shuttle';
import { trailRows } from '../src/lib/trails';
import trailLinks from '../src/lib/trail-links.json';

describe('Benefit matching', () => {
  const all = subsidiesFor('zh');
  const target = all.find(s=>s.id==='taipei-birth-subsidy')!;
  it('uses shortcuts as topics without supplying personal details', () => {
    expect(scenarioTopic('student')).toBe('education');
    expect(scenarioTopic('constructor')).toBe('');
    expect(scenarioTopic('family')).toBe('family');
    expect(benefitMatches([target],buildProfile({}),'family','2026-12-29','zh').verify).toHaveLength(1);
    expect(benefitMatches([target],buildProfile({county:'臺南市'}),'family','2026-12-29','zh').no).toHaveLength(1);
    expect(matchesTopic(all.find(s=>s.id==='disabled-student-tuition-waiver')!,'disability')).toBe(true);
    expect(matchesTopic(target,'disability')).toBe(false);
  });
  it('removes expired items, keeps eligibility cautions and puts closing dates first', () => {
    const matches = benefitMatches([target,{...target,id:'closed',deadline:'2026-12-28'},
      {...target,id:'today',deadline:'2026-12-29'}],buildProfile({county:'臺北市'}),'family','2026-12-29','zh');
    expect(matches.likely.map(x=>x.item.id)).toEqual(['today',target.id]);
    expect(matches.likely[0]?.reasons).toEqual(target.eligibility.manualChecks);
  });
});

describe('Shuttle comparison', () => {
  it('matches official stop names in both languages without losing circular route stops', () => {
    const zh = shuttleRoutes(guidesFor('zh'),'zh');
    const en = shuttleRoutes(guidesFor('en'),'en');
    expect(zh.map(x=>x.slug)).toEqual(en.map(x=>x.slug));
    const route = en.find(x=>x.slug.includes('kinmen-e-wind-lion-god-morning'))!;
    expect(route.stops[0]).toEqual({name:'山外車站',label:'Shanwai Station'});
    expect(route.stops.at(-1)).toEqual(route.stops[0]);
    expect(route.schedule).toContain('R0037');
    expect(en.every(r=>r.fares.length && r.stops.every(s=>s.label && !/\p{Script=Han}/u.test(s.label)))).toBe(true);
    expect(en.filter(r=>r.schedule).every(r=>r.stops.length>0)).toBe(true);
  });
});

describe('Trail listings', () => {
  it('pairs every agency record with both localized rows and preserves multiple counties', () => {
    const original = guidesFor('zh');
    const zh = trailRows(original,original);
    const en = trailRows(original,guidesFor('en'));
    expect(zh).toHaveLength(Object.keys(trailLinks).length);
    expect(en.map(t=>t.slug)).toEqual(zh.map(t=>t.slug));
    expect(en.every(t=>t.counties.length && t.status.startsWith('https://recreation.forest.gov.tw/Trail/'))).toBe(true);
    expect(en.some(t=>t.counties.includes('新北市') && t.counties.includes('宜蘭縣'))).toBe(true);
    expect(en.find(t=>t.slug.startsWith('jiaming-lake-'))?.warning).toContain('permit');
  });
});
