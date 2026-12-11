import { describe, expect, it } from 'vitest';
import { addDaysSafe, daysBetweenSafe, isValidIsoDate, weekdayEn, weekdayZh } from '../src/lib/datecalc';
import { addDays, daysBetween } from '../src/lib/dates';
import * as dc from '../src/lib/datecalc';

describe('datecalc', () => {
  it('re-exports the shared helpers', () => {
    expect(dc.daysBetween).toBe(daysBetween);
    expect(dc.addDays).toBe(addDays);
  });
  it('validates real calendar dates', () => {
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('2027-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('2026-1-1')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });
  it('daysBetweenSafe', () => {
    expect(daysBetweenSafe('2026-01-01', '2026-12-31')).toEqual({ ok: true, value: 364 });
    expect(daysBetweenSafe('2028-02-28', '2028-03-01')).toEqual({ ok: true, value: 2 });
    expect(daysBetweenSafe('2027-02-28', '2027-03-01')).toEqual({ ok: true, value: 1 });
    expect(daysBetweenSafe('2026-12-31', '2026-01-01')).toEqual({ ok: true, value: -364 });
    expect(daysBetweenSafe('2026-02-30', '2026-03-01').ok).toBe(false);
    expect(daysBetweenSafe('2026-03-01', 'nope').ok).toBe(false);
  });
  it('addDaysSafe', () => {
    expect(addDaysSafe('2026-12-31', 1)).toEqual({ ok: true, value: '2027-01-01' });
    expect(addDaysSafe('2026-03-01', -1)).toEqual({ ok: true, value: '2026-02-28' });
    expect(addDaysSafe('2028-03-01', -1)).toEqual({ ok: true, value: '2028-02-29' });
    expect(addDaysSafe('2026-02-30', 1).ok).toBe(false);
    expect(addDaysSafe('2026-01-01', 1.5).ok).toBe(false);
    expect(addDaysSafe('2026-01-01', NaN).ok).toBe(false);
    expect(addDaysSafe('2026-01-01', 1e12).ok).toBe(false);
  });
  it('weekday names', () => {
    expect(weekdayZh('2026-12-11')).toBe('週五');
    expect(weekdayEn('2026-12-11')).toBe('Friday');
    expect(weekdayZh('2026-12-13')).toBe('週日');
    expect(weekdayEn('2026-12-12')).toBe('Saturday');
    expect(weekdayEn('2026-02-30')).toBeNull();
    expect(weekdayZh('x')).toBeNull();
  });
});
