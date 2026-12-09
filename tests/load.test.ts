import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadSubsidies } from '../src/lib/load';
import { makeSubsidy } from './helpers';

function dirWith(items: Record<string, unknown>[]) {
  const dir = mkdtempSync(join(tmpdir(), 'nowgist-load-'));
  for (const item of items) writeFileSync(join(dir, `${item.id}.json`), JSON.stringify(item));
  return dir;
}

describe('loadSubsidies', () => {
  it('returns an empty list for a missing directory', () => {
    expect(loadSubsidies('/nonexistent/nowgist', '2026-12-09')).toEqual([]);
  });

  it('hides needs-review entries', () => {
    const dir = dirWith([
      makeSubsidy({ id: 'a-one' }),
      makeSubsidy({ id: 'b-two', status: 'needs-review', evidence: [] }),
    ]);
    expect(loadSubsidies(dir, '2026-12-09').map((s) => s.id)).toEqual(['a-one']);
  });

  it('marks expired by deadline or by status', () => {
    const dir = dirWith([
      makeSubsidy({ id: 'a-open', deadline: '2026-12-31' }),
      makeSubsidy({ id: 'b-past', deadline: '2026-12-01' }),
      makeSubsidy({ id: 'c-flag', deadline: null, status: 'expired', evidence: makeSubsidy().evidence }),
    ]);
    const byId = Object.fromEntries(loadSubsidies(dir, '2026-12-09').map((s) => [s.id, s.expired]));
    expect(byId).toEqual({ 'a-open': false, 'b-past': true, 'c-flag': true });
  });

  it('marks stale entries after 90 days', () => {
    const dir = dirWith([
      makeSubsidy({ id: 'a-fresh', lastVerified: '2026-12-01' }),
      makeSubsidy({ id: 'b-old', lastVerified: '2026-06-01' }),
    ]);
    const byId = Object.fromEntries(loadSubsidies(dir, '2026-12-09').map((s) => [s.id, s.stale]));
    expect(byId).toEqual({ 'a-fresh': false, 'b-old': true });
  });

  it('throws on an invalid file so the build fails', () => {
    const dir = dirWith([makeSubsidy({ id: 'a-bad', sourceUrl: 'nope' })]);
    expect(() => loadSubsidies(dir, '2026-12-09')).toThrow();
  });
});
