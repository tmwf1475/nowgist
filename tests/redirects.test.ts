import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { guidesFor, subsidiesFor } from '../src/lib/localized';

const rules = readFileSync('public/_redirects', 'utf8').split(/\r?\n/)
  .filter(line => line.startsWith('/')).map(line => line.split(/\s+/));
const targets = new Map(rules.map(([from, to]) => [from!, to!]));

describe('Cloudflare Pages permanent redirects', () => {
  it('covers both slash variants with the same direct destination', () => {
    expect(targets.size).toBe(rules.length);
    for (const [from, to, status] of rules) {
      const path = from!.replace(/\/$/, '');
      expect(status).toBe('301');
      expect(targets.get(path), path).toBe(to);
      expect(targets.get(`${path}/`), path).toBe(to);
      expect(targets.has(to!), from).toBe(false);
    }
  });

  it('keeps merged articles in their language and out of live page paths', () => {
    for (const locale of ['zh', 'en'] as const) {
      const base = locale === 'zh' ? '/zh-tw/' : '/en/';
      const live = new Set([
        ...guidesFor(locale).map(g => `${base}guides/${g.slug}/`),
        ...subsidiesFor(locale).map(s => `${base}subsidies/${s.id}/`),
      ]);
      for (const [from, to] of targets) {
        if (!from.startsWith(base) || from === base) continue;
        expect(live.has(to), from).toBe(true);
        expect(live.has(from), from).toBe(false);
      }
    }
  });
});
