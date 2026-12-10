import { describe, it, expect } from 'vitest';
import { compareRows } from '../src/lib/compare';
import { makeSubsidy } from './helpers';

const view = (o: Record<string, unknown>, expired = false) => ({ ...makeSubsidy(o), expired }) as never;

describe('compareRows', () => {
  it('returns one row per main city that has a birth subsidy, in MAIN_CITIES order', () => {
    const all = [
      view({ id: 'tainan-birth-subsidy', eligibility: { counties: ['臺南市'] } }),
      view({ id: 'taipei-birth-subsidy', eligibility: { counties: ['臺北市'] } }),
      view({ id: 'other', eligibility: { counties: ['臺北市'] } }),
    ];
    expect(compareRows(all).map((r) => r.city)).toEqual(['臺北市', '臺南市']);
  });
  it('skips expired subsidies', () => {
    const s = view({ id: 'taipei-birth-subsidy', eligibility: { counties: ['臺北市'] } }, true);
    expect(compareRows([s])).toEqual([]);
  });
});
