import { describe, expect, it } from 'vitest';
import { amortize } from '../src/lib/loan';

function ok(i: Parameters<typeof amortize>[0]) {
  const r = amortize(i);
  if ('error' in r) throw new Error(r.error);
  return r;
}

describe('amortize', () => {
  it('zero rate splits evenly', () => {
    const r = ok({ principal: 1200000, annualRatePct: 0, years: 10 });
    expect(r.monthly).toBe(10000);
    expect(r.totalInterest).toBe(0);
    expect(r.schedule).toHaveLength(120);
  });
  it('final balance is ~0 and totals agree', () => {
    const r = ok({ principal: 10000000, annualRatePct: 2.2, years: 30 });
    expect(r.schedule).toHaveLength(360);
    expect(Math.abs(r.schedule[359].balance)).toBeLessThan(1e-9 * 10000000);
    expect(r.totalPaid).toBeCloseTo(r.monthly * 360, 6);
    expect(r.totalInterest).toBeCloseTo(r.totalPaid - 10000000, 6);
    expect(r.schedule[0].n).toBe(1);
  });
  it('interest + principal = monthly on each row', () => {
    const r = ok({ principal: 500000, annualRatePct: 3, years: 5 });
    for (const row of r.schedule) expect(row.interest + row.principal).toBeCloseTo(r.monthly, 8);
  });
  it('stays accurate at tiny rates', () => {
    for (const pct of [1e-9, 1e-12, 1e-15]) {
      const r = ok({ principal: 1000000, annualRatePct: pct, years: 10 });
      expect(Math.abs(r.monthly - 1000000 / 120) / (1000000 / 120)).toBeLessThan(1e-6);
      expect(Math.abs(r.schedule[119].balance)).toBeLessThan(1e-9 * 1000000);
    }
  });
  it('rejects bad inputs', () => {
    const bad = [
      { principal: 0, annualRatePct: 2, years: 10 },
      { principal: -1, annualRatePct: 2, years: 10 },
      { principal: 100, annualRatePct: -1, years: 10 },
      { principal: 100, annualRatePct: 2, years: 0 },
      { principal: 100, annualRatePct: 2, years: -3 },
      { principal: NaN, annualRatePct: 2, years: 3 },
      { principal: Infinity, annualRatePct: 2, years: 3 },
      { principal: 100, annualRatePct: NaN, years: 3 },
      { principal: 100, annualRatePct: 2, years: 1.01 },
      { principal: 100, annualRatePct: 2, years: 101 },
    ];
    for (const b of bad) expect('error' in amortize(b), JSON.stringify(b)).toBe(true);
  });
  it('accepts half-year terms and the 1200-month cap', () => {
    expect('error' in amortize({ principal: 100, annualRatePct: 1, years: 0.5 })).toBe(false);
    expect('error' in amortize({ principal: 100, annualRatePct: 1, years: 100 })).toBe(false);
  });
});
