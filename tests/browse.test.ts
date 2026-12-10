import { describe, expect, it } from 'vitest';
import { byCategory, byCounty, closingSoon, recentlyVerified } from '../src/lib/browse';
import { loadSubsidies } from '../src/lib/load';

const all = loadSubsidies('tests/fixtures/site', '2026-12-10');

describe('browse helpers', () => {
  it('closingSoon returns unexpired items due within the window', () => {
    expect(closingSoon(all, '2099-12-10', 30).map((s) => s.id)).toContain('sample-rent');
    expect(closingSoon(all, '2099-10-01', 30).map((s) => s.id)).not.toContain('sample-rent');
  });
  it('recentlyVerified sorts newest first and caps the count', () => {
    const r = recentlyVerified(all, 1);
    expect(r).toHaveLength(1);
    const dates = recentlyVerified(all, 10).map((s) => s.lastVerified);
    expect([...dates].sort().reverse()).toEqual(dates);
  });
  it('byCategory filters by category key', () => {
    expect(byCategory(all, 'housing').map((s) => s.id)).toEqual(['sample-rent']);
  });
  it('byCounty returns only items listing that county', () => {
    expect(byCounty(all, '臺北市').map((s) => s.id)).toEqual(['sample-rent']);
    expect(byCounty(all, '高雄市')).toEqual([]);
  });
});
