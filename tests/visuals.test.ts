import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { visualProblems } from '../src/lib/visuals';

describe('page diagrams', () => {
  for (const kind of ['guides', 'subsidies'] as const) {
    it(`every ${kind} page has a current, checked diagram`, () => {
      const problems = readdirSync(`data/${kind}`)
        .filter((f) => f.endsWith('.json'))
        .flatMap((f) => visualProblems(kind, f.slice(0, -5)).map((p) => `${f}: ${p}`));
      expect(problems).toEqual([]);
    });
  }
});
