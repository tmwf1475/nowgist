import { afterEach, describe, expect, it } from 'vitest';
import { daysBetween, isExpired, isStale, STALE_AFTER_DAYS, today } from '../src/lib/dates';

describe('daysBetween', () => {
  it('counts whole days', () => {
    expect(daysBetween('2026-12-01', '2026-12-01')).toBe(0);
    expect(daysBetween('2026-12-01', '2026-12-31')).toBe(30);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
  });
});

describe('isExpired', () => {
  it('is never expired without a deadline', () => {
    expect(isExpired(null, '2030-01-01')).toBe(false);
  });
  it('is still open on the deadline day', () => {
    expect(isExpired('2026-12-31', '2026-12-31')).toBe(false);
  });
  it('is expired the day after the deadline', () => {
    expect(isExpired('2026-12-31', '2027-01-01')).toBe(true);
  });
});

describe('isStale', () => {
  it('uses a 90 day limit by default', () => {
    expect(STALE_AFTER_DAYS).toBe(90);
  });
  it('is fresh at exactly 90 days', () => {
    expect(isStale('2026-01-01', '2026-04-01')).toBe(false); // 90 days
  });
  it('is stale at 91 days', () => {
    expect(isStale('2026-01-01', '2026-04-02')).toBe(true);
  });
});

describe('today', () => {
  const orig = process.env.NOWGIST_TODAY;
  afterEach(() => {
    if (orig === undefined) delete process.env.NOWGIST_TODAY;
    else process.env.NOWGIST_TODAY = orig;
  });
  it('honours the NOWGIST_TODAY override', () => {
    process.env.NOWGIST_TODAY = '2030-01-02';
    expect(today()).toBe('2030-01-02');
  });
  it('falls back to a YYYY-MM-DD date', () => {
    delete process.env.NOWGIST_TODAY;
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
