import { describe, it, expect } from 'vitest';
import { guidesFor, subsidiesFor } from '../src/lib/localized';
import { benefitComparisons, benefitGroups } from '../src/lib/benefit-guides';
import { travelComparisons, compareStops } from '../src/lib/travel-comparisons';
import { pairPriority } from '../src/lib/route-pair';

describe('inline guide comparisons', () => {
  it('deduplicates a loop and does not pair two routes on one ambiguous name', () => {
    const a = { name:'甲',label:'A' }, b = { name:'乙',label:'B' }, c = { name:'丙',label:'C' };
    expect(compareStops([a,b,a],[a,c])).toEqual({shared:[a],onlyHere:[b],onlyThere:[c]});
    expect(pairPriority('city','other',1)).toBe(0);
  });
  it('compares the two Kinmen departures and keeps trails in the same area', () => {
    const zh = guidesFor('zh');
    for (const locale of ['zh','en'] as const) {
      const comparisons = travelComparisons(zh,guidesFor(locale),locale);
      const pair = [...comparisons].find(([id])=>id.includes('kinmen-e-wind-lion-god-morning'))?.[1];
      expect(pair?.kind === 'bus' && pair.slug).toContain('kinmen-e-wind-lion-god-afternoon');
      for (const [id, group] of comparisons) {
        if (group?.kind !== 'trail') continue;
        const [first,...others] = group.rows;
        expect(first!.slug).toBe(id);
        expect(others.every(r=>r.slug !== id && r.counties.some(c=>first!.counties.includes(c)))).toBe(true);
      }
    }
  });
  it('does not promote expired, stale or unavailable grants', () => {
    const all = subsidiesFor('zh');
    const ids = new Set(all.map(s=>s.id));
    for (const group of benefitGroups) expect(group.ids.filter(id=>!ids.has(id))).toEqual([]);
    const sample = all.filter(s=>['unemployment-benefit','job-training-living-allowance','early-reemployment-bonus'].includes(s.id))
      .map(s=>({...s,stale:false,expired:false}));
    expect(benefitComparisons(sample,'en').size).toBe(3);
    sample[0]!.expired=true;
    expect(benefitComparisons(sample,'en').size).toBe(2);
    sample[1]!.stale=true;
    expect(benefitComparisons(sample,'en').size).toBe(0);
  });
});
