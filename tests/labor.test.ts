import { describe, expect, it } from 'vitest';
import { annualLeave, fullMonths, severance, unusedLeavePay, weekdayOvertime } from '../src/lib/labor';

describe('fullMonths', () => {
  it('counts whole months only', () => {
    expect(fullMonths('2026-01-15', '2026-07-14')).toBe(5);
    expect(fullMonths('2026-01-15', '2026-07-15')).toBe(6);
    expect(fullMonths('2026-12-10', '2026-12-01')).toBe(0);
  });
});

describe('annualLeave (勞基法 §38)', () => {
  const cases: [string, number][] = [
    ['2026-06-11', 0], ['2026-06-10', 3], ['2025-12-11', 3], ['2025-12-10', 7],
    ['2024-12-11', 7], ['2024-12-10', 10], ['2023-12-11', 10], ['2023-12-10', 14],
    ['2021-12-11', 14], ['2021-12-10', 15], ['2017-12-11', 15], ['2016-12-10', 16],
    ['2015-12-10', 17], ['1990-01-01', 30],
  ];
  it.each(cases)('start %s on 2026-12-10', (start, days) => {
    expect(annualLeave(start, '2026-12-10').days).toBe(days);
  });
});

describe('unusedLeavePay (施行細則 §24-1)', () => {
  it('multiplies days by monthly wage / 30', () => {
    expect(unusedLeavePay(3, 30000)).toBe(3000);
    expect(unusedLeavePay(0, 30000)).toBe(0);
  });
});

describe('severance', () => {
  it('old system: one month per year, remainder prorated, partial month counts as a month', () => {
    expect(severance('old', '2020-01-01', '2023-01-01', 30000)).toMatchObject({ months: 36, amount: 90000 });
    expect(severance('old', '2020-01-01', '2020-07-10', 30000)).toMatchObject({ months: 7, amount: 17500 });
  });
  it('new system: half a month per year, capped at six months', () => {
    expect(severance('new', '2020-01-01', '2023-01-01', 30000)).toMatchObject({ months: 36, amount: 45000, capped: false });
    const r = severance('new', '2000-01-01', '2026-01-01', 30000);
    expect(r).toMatchObject({ amount: 180000, capped: true });
  });
});

describe('weekdayOvertime (勞基法 §24)', () => {
  it('pays 4/3 for the first two hours and 5/3 for the next two', () => {
    expect(weekdayOvertime(300, 2)).toEqual({ pay: 800, counted: 2, excess: 0 });
    expect(weekdayOvertime(300, 4)).toEqual({ pay: 1800, counted: 4, excess: 0 });
  });
  it('does not price hours beyond four', () => {
    expect(weekdayOvertime(300, 5)).toEqual({ pay: 1800, counted: 4, excess: 1 });
  });
});
