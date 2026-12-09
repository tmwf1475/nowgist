import { describe, expect, it } from 'vitest';
import {
  diffSnapshots, extractText, hashText, idsNeedingAlert, pruneToSources, recordFailure, recordSuccess,
  type Snapshot,
} from '../src/lib/snapshot';

describe('extractText', () => {
  const html = `<html><body>
    <nav>選單</nav>
    <div id="list"><p>公告一</p>
    <p>公告二</p><script>var x=1</script></div>
    <footer>瀏覽人次 12345</footer></body></html>`;
  it('drops scripts, nav and footer and collapses whitespace', () => {
    expect(extractText(html)).toBe('公告一 公告二');
  });
  it('restricts to a selector when given', () => {
    expect(extractText(html, '#list p:first-child')).toBe('公告一');
  });
  it('returns an empty string when the selector matches nothing', () => {
    expect(extractText(html, '#nope')).toBe('');
  });
});

describe('hashText', () => {
  it('is stable and sensitive to changes', () => {
    expect(hashText('a')).toBe(hashText('a'));
    expect(hashText('a')).not.toBe(hashText('b'));
  });
});

describe('diffSnapshots', () => {
  const snap = (id: string, hash: string): Snapshot => ({ id, url: `https://example.com/${id}`, hash, fetchedAt: '2026-12-09' });
  it('classifies new, changed and unchanged sources', () => {
    const prev = { a: snap('a', 'h1'), b: snap('b', 'h2') };
    const next = [snap('a', 'h1'), snap('b', 'h9'), snap('c', 'h3')];
    expect(diffSnapshots(prev, next)).toEqual([
      { id: 'a', kind: 'unchanged' },
      { id: 'b', kind: 'changed' },
      { id: 'c', kind: 'new' },
    ]);
  });
});

describe('failure tracking', () => {
  it('counts consecutive failures and resets on success', () => {
    let s = recordFailure({}, 'mol', 'timeout', '2026-12-07');
    s = recordFailure(s, 'mol', 'timeout', '2026-12-08');
    expect(s.mol.count).toBe(2);
    expect(s.mol.since).toBe('2026-12-07');
    expect(idsNeedingAlert(s)).toEqual([]);
    s = recordFailure(s, 'mol', '503', '2026-12-09');
    expect(idsNeedingAlert(s)).toEqual(['mol']);
    expect(s.mol.lastError).toBe('503');
    s = recordSuccess(s, 'mol');
    expect(s.mol).toBeUndefined();
  });
  it('does not mutate its input', () => {
    const before = {};
    recordFailure(before, 'x', 'e', '2026-12-09');
    expect(before).toEqual({});
  });
});

describe('pruneToSources', () => {
  it('removes unknown keys and keeps known ones', () => {
    expect(pruneToSources({ a: 1, b: 2, c: 3 }, ['a', 'c'])).toEqual({ a: 1, c: 3 });
  });
  it('does not mutate its input', () => {
    const input = { a: 1, b: 2 };
    pruneToSources(input, ['a']);
    expect(input).toEqual({ a: 1, b: 2 });
  });
  it('returns {} for empty sourceIds', () => {
    expect(pruneToSources({ a: 1 }, [])).toEqual({});
  });
});
