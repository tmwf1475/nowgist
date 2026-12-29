import { describe, expect, it } from 'vitest';
import { loadGuides } from '../src/lib/guides';
import { loadJourneys, journeysOf } from '../src/lib/journeys';
import { travelTasks } from '../src/lib/travel-tasks';

describe('journeys', () => {
  const slugs = new Set(loadGuides().map((g) => g.slug));
  const journeys = loadJourneys();

  it('has at least one journey', () => expect(journeys.length).toBeGreaterThan(0));
  it('has a bilingual action for every travel guide used by a checklist', () => {
    for (const j of journeys) for (const slug of j.stages.flatMap(s => s.slugs)) {
      expect(travelTasks[slug]?.[0],slug).toMatch(/\p{Script=Han}/u);
      expect(travelTasks[slug]?.[1],slug).toMatch(/^[A-Z]/);
    }
  });

  it('only lists guides that exist, and none twice', () => {
    for (const j of journeys) {
      const all = j.stages.flatMap((s) => s.slugs);
      expect(all.filter((s) => !slugs.has(s)), j.id).toEqual([]);
      expect(new Set(all).size, `${j.id} repeats a guide`).toBe(all.length);
    }
  });

  it('finds the journeys a guide belongs to', () => {
    expect(journeysOf('visit-japan-web').map((j) => j.id)).toContain('japan-first-trip');
    expect(journeysOf('no-such-guide')).toEqual([]);
  });
});
