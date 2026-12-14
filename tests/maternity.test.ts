import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  INFO,
  RULES,
  maternityBenefit,
  parentalLeaveAllowance,
  type MaternityInput,
  type ParentalInput,
} from '../src/lib/maternity';
import { en } from '../src/lib/i18n/en';
import { zh } from '../src/lib/i18n/zh';

const research = readFileSync(new URL('../docs/research/maternity-benefits.md', import.meta.url), 'utf8');
// Blockquote lines are joined after dropping the leading "> " (as in the research file's own verification),
// then all whitespace is removed from both sides.
const squash = (s: string) => s.replace(/^> ?/gm, '').replace(/\s+/g, '');
const doc = squash(research);
const inResearch = (q: string) => doc.includes(squash(q));

const mBase: MaternityInput = { avgInsuredSalary: 36300, event: 'birth', insuredDaysMet: true, insuredFullYear: true };
const m = (over: Partial<MaternityInput>) => maternityBenefit({ ...mBase, ...over });
const pBase: ParentalInput = { avgInsuredSalary: 36300, months: 1 };
const p = (over: Partial<ParentalInput>) => parentalLeaveAllowance({ ...pBase, ...over });

describe('RULES and INFO match the verified research file', () => {
  it('every quote is verbatim (whitespace-insensitive) in docs/research/maternity-benefits.md', () => {
    for (const r of [...Object.values(RULES), ...Object.values(INFO)]) {
      expect(r.quote.length).toBeGreaterThan(20);
      expect(inResearch(r.quote), r.article).toBe(true);
    }
  });
  it('quotes shown on the page are verbatim and identical (untranslated) in both locales', () => {
    for (const k of ['salaryQuoteM', 'salaryQuoteP', 'prematureQuote', 'amendQuote'] as const) {
      expect(inResearch(zh.maternity[k]), k).toBe(true);
      expect(en.maternity[k]).toBe(zh.maternity[k]);
    }
  });
  it('both 要點 name 勞動部 as issuer (backs the page wording)', () => {
    expect(INFO.topUpIssuer.quote.startsWith('一、勞動部')).toBe(true);
    expect(INFO.subsidyIssuer.quote.startsWith('一、勞動部')).toBe(true);
  });
  it('the in-force 就業保險法 articles are the 111-01-12 (歷史法規) text, not the amended text', () => {
    expect(RULES.parentalRate.quote.startsWith('育嬰留職停薪津貼')).toBe(true);
    expect(INFO.parentalConditions.quote).toContain('育嬰留職停薪津貼：被保險人之保險年資合計滿一年以上，子女滿三歲前');
  });
});

describe('maternityBenefit (勞工保險條例 §31, §32, §76-1, §19; 施行細則 §55)', () => {
  it('36,300 -> 60 days of the daily unit (÷30) = 72,600', () => {
    expect(m({})).toMatchObject({ ok: true, days: 60, exact: 72600, amount: 72600 });
  });
  it('42,000 -> 84,000; 早產 gives the same amount', () => {
    expect(m({ avgInsuredSalary: 42000 })).toMatchObject({ ok: true, amount: 84000 });
    expect(m({ avgInsuredSalary: 42000, event: 'premature' })).toMatchObject({ ok: true, amount: 84000 });
  });
  it('rounds 角以下四捨五入 to whole NT$ (half up)', () => {
    expect(m({ avgInsuredSalary: 30000.25 })).toMatchObject({ ok: true, exact: 60000.5, amount: 60001 });
    expect(m({ avgInsuredSalary: 30000.2 })).toMatchObject({ ok: true, exact: 60000.4, amount: 60000 });
    expect(m({ avgInsuredSalary: 30000.24 })).toMatchObject({ ok: true, exact: 60000.48, amount: 60000 });
    expect(m({ avgInsuredSalary: 30000.3 })).toMatchObject({ ok: true, exact: 60000.6, amount: 60001 });
    expect(m({ avgInsuredSalary: 1.25 })).toMatchObject({ ok: true, exact: 2.5, amount: 3 });
  });
  it('lists the rules used', () => {
    const r = m({});
    if (!r.ok) throw new Error('expected ok');
    expect(r.rules).toEqual([RULES.maternityEligibility, RULES.maternityStandard, RULES.maternityStopped, RULES.dailyUnit, RULES.rounding]);
  });
  it('insured-days condition not met -> not-eligible, no amount', () => {
    for (const event of ['birth', 'premature'] as const) {
      const r = m({ event, insuredDaysMet: false });
      expect(r).toMatchObject({ ok: false, reason: 'not-eligible', field: null });
      expect(r).not.toHaveProperty('amount');
    }
  });
  it('insured under one year -> needs-review (第19條第4項 unclear), no amount', () => {
    const r = m({ insuredFullYear: false });
    expect(r).toMatchObject({ ok: false, reason: 'needs-review', field: null });
    expect(r).not.toHaveProperty('amount');
    expect(m({ insuredFullYear: false, event: 'premature' })).toMatchObject({ ok: false, reason: 'needs-review' });
  });
  it('the days condition is checked before the one-year question', () => {
    expect(m({ insuredDaysMet: false, insuredFullYear: false })).toMatchObject({ ok: false, reason: 'not-eligible' });
  });
  it('invalid salary or event', () => {
    for (const avgInsuredSalary of [0, -1, 0.99, Number.NaN, Number.POSITIVE_INFINITY, 30000.555]) {
      expect(m({ avgInsuredSalary })).toMatchObject({ ok: false, reason: 'invalid', field: 'salary' });
    }
    expect(m({ event: 'miscarriage' as never })).toMatchObject({ ok: false, reason: 'invalid', field: 'event' });
    expect(m({ avgInsuredSalary: 1 })).toMatchObject({ ok: true, amount: 2 });
  });
  it('rejects salaries too large to calculate exactly (overflow guard)', () => {
    for (const avgInsuredSalary of [1e307, Number.MAX_VALUE, 1e15]) {
      expect(m({ avgInsuredSalary })).toMatchObject({ ok: false, reason: 'invalid' });
    }
    // Guard: salary in cents x 60 days (+ 50 for rounding) must be a safe integer.
    const maxCents = Math.floor((Number.MAX_SAFE_INTEGER - 50) / 60);
    const below = m({ avgInsuredSalary: maxCents / 100 });
    expect(below.ok).toBe(true);
    if (below.ok) {
      expect(below.exact).toBe((maxCents * 2) / 100);
      expect(Number.isSafeInteger(below.amount)).toBe(true);
    }
    expect(m({ avgInsuredSalary: (maxCents + 1) / 100 })).toMatchObject({ ok: false, reason: 'invalid' });
  });
});

describe('parentalLeaveAllowance (就業保險法 §19-2 in force; 育嬰留職停薪薪資補助要點 第五點)', () => {
  it('勞保局 example: 36,300 -> 21,780 (60%) + 7,260 (20%) = 29,040 per full month', () => {
    expect(p({})).toMatchObject({ ok: true, monthlyLaw: 21780, monthlySubsidy: 7260, monthly: 29040, months: 1, total: 29040 });
  });
  it('36,300 for 6 months -> 174,240', () => {
    expect(p({ months: 6 })).toMatchObject({ ok: true, totalLaw: 130680, totalSubsidy: 43560, total: 174240 });
  });
  it('42,000 -> 33,600 per month (the 1-day 1,120 example = 33,600 / 30; part months are not supported)', () => {
    const r = p({ avgInsuredSalary: 42000 });
    expect(r).toMatchObject({ ok: true, monthly: 33600 });
    if (r.ok) expect(r.monthly / 30).toBe(1120);
  });
  it('returns exact, unrounded values without float noise', () => {
    expect(p({ avgInsuredSalary: 33333, months: 3 })).toMatchObject({ monthlyLaw: 19999.8, monthlySubsidy: 6666.6, monthly: 26666.4, total: 79999.2 });
    expect(p({ avgInsuredSalary: 30000.01 })).toMatchObject({ monthlyLaw: 18000.006, monthlySubsidy: 6000.002, monthly: 24000.008 });
  });
  it('lists the rules used', () => {
    const r = p({});
    if (!r.ok) throw new Error('expected ok');
    expect(r.rules).toEqual([RULES.parentalRate, RULES.subsidyScope, RULES.subsidyRate]);
  });
  it('months must be a whole number from 1 to 6', () => {
    for (const months of [1, 2, 3, 4, 5, 6]) expect(p({ months })).toMatchObject({ ok: true, months });
    for (const months of [0, 7, 1.5, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(p({ months })).toMatchObject({ ok: false, reason: 'invalid', field: 'months' });
    }
  });
  it('invalid salary', () => {
    for (const avgInsuredSalary of [0, -1, 0.5, Number.NaN, Number.POSITIVE_INFINITY, 30000.555]) {
      expect(p({ avgInsuredSalary })).toMatchObject({ ok: false, reason: 'invalid', field: 'salary' });
    }
    // Salary is checked before months.
    expect(p({ avgInsuredSalary: 0, months: 7 })).toMatchObject({ field: 'salary' });
  });
  it('rejects salaries too large to calculate exactly (overflow guard)', () => {
    for (const avgInsuredSalary of [1e307, Number.MAX_VALUE, 1e15]) {
      expect(p({ avgInsuredSalary, months: 6 })).toMatchObject({ ok: false, reason: 'invalid' });
    }
    // Guard: salary in cents x 80 percent x 6 months must be a safe integer.
    const maxCents = Math.floor(Number.MAX_SAFE_INTEGER / 480);
    const below = p({ avgInsuredSalary: maxCents / 100, months: 6 });
    expect(below.ok).toBe(true);
    if (below.ok) expect(below.total).toBe((maxCents * 480) / 10000);
    expect(p({ avgInsuredSalary: (maxCents + 1) / 100 })).toMatchObject({ ok: false, reason: 'invalid' });
  });
});
