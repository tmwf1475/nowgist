import { describe, expect, it } from 'vitest';
import { addDays, addMonths } from '../src/lib/dates';

describe('addDays', () => {
  it('moves forward and backward across month ends', () => {
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
    expect(addDays('2027-06-15', -30)).toBe('2027-05-16');
    expect(addDays('2027-06-15', 60)).toBe('2027-08-14');
  });
  it('handles leap years', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });
});

describe('addMonths', () => {
  it('clamps to the last day of the target month', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2027-03-31', -1)).toBe('2027-02-28');
  });
  it('crosses year boundaries in both directions', () => {
    expect(addMonths('2027-11-15', 3)).toBe('2028-02-15');
    expect(addMonths('2027-01-15', -2)).toBe('2026-11-15');
    expect(addMonths('2027-12-31', 12)).toBe('2028-12-31');
  });
  it('returns the same date for 0', () => {
    expect(addMonths('2027-05-20', 0)).toBe('2027-05-20');
  });
});
