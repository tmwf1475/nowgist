import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PING_SOURCE, REGISTRATION_SOURCE, pingToSqm, sqmToPing } from '../src/lib/area';

const research = readFileSync(new URL('../docs/research/ping.md', import.meta.url), 'utf8');
const squash = (s: string) => s.replace(/\s+/g, '');

describe('PING_SOURCE matches the verified research file', () => {
  it('every recorded quote is verbatim (whitespace-insensitive) in docs/research/ping.md', () => {
    const doc = squash(research);
    expect(PING_SOURCE.quotes.length).toBeGreaterThan(0);
    for (const q of PING_SOURCE.quotes) {
      expect(q.length).toBeGreaterThan(20);
      expect(doc.includes(squash(q)), q).toBe(true);
    }
  });
  it('every recorded URL is a Source of the research file', () => {
    for (const u of PING_SOURCE.urls) expect(research.includes(`- Source: ${u}`), u).toBe(true);
  });
  it('each quote appears under its own Source block in the research file', () => {
    const sections = research.split(/^### /m).slice(1);
    const under = (url: string, quote: string) =>
      sections.some((sec) => sec.includes(`- Source: ${url}`) && squash(sec).includes(squash(quote)));
    expect(PING_SOURCE.entries.map((e) => e.quote)).toEqual([...PING_SOURCE.quotes]);
    for (const e of PING_SOURCE.entries) expect(under(PING_SOURCE.urls[e.source], e.quote), e.quote).toBe(true);
    expect(under(REGISTRATION_SOURCE.url, REGISTRATION_SOURCE.quote)).toBe(true);
    // a quote must not be credited to a different page
    expect(under(PING_SOURCE.urls[2], PING_SOURCE.entries[0].quote)).toBe(false);
  });
  it('the factor used is the one stated in the quotes (1平方公尺=0.3025坪)', () => {
    expect(PING_SOURCE.pingPerSqm).toBe(0.3025);
    expect(PING_SOURCE.quotes.some((q) => q.includes('一平方公尺=0.3025坪'))).toBe(true);
  });
});

describe('sqmToPing / pingToSqm', () => {
  it('worked example on the 地政事務所 pages: 100平方公尺*0.3025=30.25(坪)', () => {
    expect(sqmToPing(100)).toBeCloseTo(30.25, 12);
  });
  it('e-land table: 1平方公尺 = 0.3025坪, 10平方公尺 = 3.025坪, 10,000平方公尺 = 3,025坪', () => {
    expect(sqmToPing(1)).toBe(0.3025);
    expect(sqmToPing(10)).toBeCloseTo(3.025, 12);
    expect(sqmToPing(10000)).toBeCloseTo(3025, 9);
  });
  it('hand check: 30.25 坪 / 0.3025 = 100 平方公尺', () => {
    expect(pingToSqm(30.25)).toBeCloseTo(100, 10);
  });
  it('1 坪 rounds to the stated 1坪 = 3.3058平方公尺 at 4 decimals', () => {
    expect(Number(pingToSqm(1)!.toFixed(4))).toBe(3.3058);
  });
  it('zero converts to zero', () => {
    expect(pingToSqm(0)).toBe(0);
    expect(sqmToPing(0)).toBe(0);
  });
  it('round-trips within 1e-9 relative', () => {
    for (const x of [0.01, 1, 3.3058, 25, 30.25, 123.456, 9999.99, 1e6]) {
      expect(Math.abs(sqmToPing(pingToSqm(x)!)! - x) / x).toBeLessThan(1e-9);
      expect(Math.abs(pingToSqm(sqmToPing(x)!)! - x) / x).toBeLessThan(1e-9);
    }
  });
  it('non-finite or negative input -> null', () => {
    for (const bad of [-1, -0.0001, NaN, Infinity, -Infinity]) {
      expect(pingToSqm(bad)).toBeNull();
      expect(sqmToPing(bad)).toBeNull();
    }
  });
});
