import { describe, it, expect } from 'vitest';
import { homeSections, homeStats, type HomeInput } from '../src/lib/home-sections';

const base: HomeInput = { subsidyCount: 10, closingCount: 0, recentCount: 0, planIds: [], toolCount: 3 };

describe('homeSections', () => {
  it('always includes the fixed set', () => {
    expect(homeSections(base)).toEqual(['hero', 'stats', 'toolbox', 'scenarios', 'counties', 'how']);
  });
  it('omits closing at 0 and includes it at 3', () => {
    expect(homeSections(base)).not.toContain('closing');
    expect(homeSections({ ...base, closingCount: 3 })).toContain('closing');
  });
  it('omits planners for unknown plan ids, includes for known', () => {
    expect(homeSections({ ...base, planIds: ['sample-birth'] })).not.toContain('planners');
    expect(homeSections({ ...base, planIds: ['birth'] })).toContain('planners');
  });
  it('includes recent only when recentCount > 0', () => {
    expect(homeSections(base)).not.toContain('recent');
    expect(homeSections({ ...base, recentCount: 1 })).toContain('recent');
  });
  it('puts travel guides right after the hero when there are any', () => {
    expect(homeSections({ ...base, guideCount: 3 }).slice(0, 3)).toEqual(['hero', 'travel', 'stats']);
  });
  it('preserves fixed order', () => {
    expect(homeSections({ ...base, closingCount: 3, recentCount: 2, planIds: ['birth'] })).toEqual([
      'hero', 'stats', 'closing', 'planners', 'toolbox', 'scenarios', 'counties', 'recent', 'how',
    ]);
  });
});

describe('homeStats', () => {
  it('counts plans in PLAN_LINKS only and passes counties through', () => {
    expect(homeStats({ subsidyCount: 7, countiesWithData: 6, planIds: ['birth', 'laid-off', 'x'], toolCount: 4 })).toEqual({
      subsidies: 7, counties: 6, plans: 2, tools: 4,
    });
  });
  it('reports 0 counties when none have data', () => {
    expect(homeStats({ subsidyCount: 0, countiesWithData: 0, planIds: [], toolCount: 4 }).counties).toBe(0);
  });
});
