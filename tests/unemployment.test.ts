import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RULES, unemploymentBenefit, type UnemploymentInput } from '../src/lib/unemployment';
import { en } from '../src/lib/i18n/en';
import { zh } from '../src/lib/i18n/zh';

const research = readFileSync(new URL('../docs/research/unemployment-benefit.md', import.meta.url), 'utf8');
const squash = (s: string) => s.replace(/\s+/g, '');

const base: UnemploymentInput = { avgInsuredSalary: 30000, age45AtExit: false, disabled: false, dependants: 0 };
const run = (over: Partial<UnemploymentInput>) => unemploymentBenefit({ ...base, ...over });

describe('RULES match the verified research file', () => {
  it('every quote is verbatim (whitespace-insensitive) in docs/research/unemployment-benefit.md', () => {
    const doc = squash(research);
    for (const r of Object.values(RULES)) {
      expect(r.quote.length).toBeGreaterThan(20);
      expect(doc.includes(squash(r.quote)), r.article).toBe(true);
    }
  });
  it('the 平均月投保薪資 quote shown on the page is verbatim and untranslated', () => {
    expect(squash(research).includes(squash(zh.unemployment.salaryQuote))).toBe(true);
    expect(en.unemployment.salaryQuote).toBe(zh.unemployment.salaryQuote);
  });
  // 第19-1條 is quoted once (from the current LawAll page) in a section headed "same in both versions".
  // That claim rests on the research file's ## Verification section (every quote in such a section was
  // also found in the 111-01-12 歷史法規 text, 23 of 23); the file does not reproduce the old text of
  // 第19-1條 separately, so there is nothing further to assert here.
  it('Article 16 quote is identical in the in-force (111-01-12) and amended (115-12-02) texts', () => {
    // The research file quotes 第16條第1項 once from LawAll (amended) and once from LawOldVer (in force).
    const n = squash(research).split(squash(RULES.rate.quote)).length - 1;
    expect(n).toBeGreaterThanOrEqual(2);
  });
});

describe('unemploymentBenefit (就業保險法 §16, §19-1)', () => {
  it('勞保局 FAQ 11 worked example: 30,000 with 2 dependants -> 18,000 + 6,000 = 24,000', () => {
    const r = run({ dependants: 2 });
    expect(r).toMatchObject({ ok: true, monthlyBase: 18000, dependantsRate: 0.2, monthlySupplement: 6000, monthly: 24000, months: 6, total: 144000 });
  });
  it('勞保局 FAQ 11 worked example without dependants -> 18,000', () => {
    expect(run({})).toMatchObject({ ok: true, monthlyBase: 18000, dependantsRate: 0, monthlySupplement: 0, monthly: 18000, months: 6, total: 108000 });
  });
  it('max duration: 6 months normally, 9 if 45+ at exit or disability certificate (either or both)', () => {
    expect(run({})).toMatchObject({ months: 6 });
    expect(run({ age45AtExit: true })).toMatchObject({ months: 9, total: 162000 });
    expect(run({ disabled: true })).toMatchObject({ months: 9, total: 162000 });
    expect(run({ age45AtExit: true, disabled: true })).toMatchObject({ months: 9 });
    expect(run({ age45AtExit: true, dependants: 2 })).toMatchObject({ months: 9, total: 216000 });
  });
  it('dependants supplement: +10% each, at most 20%', () => {
    expect(run({ dependants: 1 })).toMatchObject({ dependantsRate: 0.1, monthlySupplement: 3000, monthly: 21000 });
    expect(run({ dependants: 2 })).toMatchObject({ dependantsRate: 0.2, monthlySupplement: 6000, monthly: 24000 });
    expect(run({ dependants: 3 })).toMatchObject({ dependantsRate: 0.2, monthlySupplement: 6000, monthly: 24000 });
    expect(run({ dependants: 5 })).toMatchObject({ dependantsRate: 0.2, monthlySupplement: 6000, monthly: 24000 });
  });
  it('returns unrounded values without float noise', () => {
    const r = run({ avgInsuredSalary: 33333, dependants: 1 });
    expect(r).toMatchObject({ monthlyBase: 19999.8, monthlySupplement: 3333.3, monthly: 23333.1, total: 139998.6 });
    expect(run({ avgInsuredSalary: 30000.5 })).toMatchObject({ monthlyBase: 18000.3 });
  });
  it('lists the rules used, with article and quote', () => {
    const r = run({ dependants: 2 });
    if (!r.ok) throw new Error('expected ok');
    expect(r.rules).toEqual([RULES.rate, RULES.dependants, RULES.dependantsDef]);
  });
  it('accepts at most two decimal places and at least 1', () => {
    expect(run({ avgInsuredSalary: 30000.55 })).toMatchObject({ ok: true, monthlyBase: 18000.33 });
    expect(run({ avgInsuredSalary: 1 })).toMatchObject({ ok: true, monthlyBase: 0.6 });
    for (const avgInsuredSalary of [30000.555, 0.5, 0.99, 0.01]) {
      expect(run({ avgInsuredSalary })).toMatchObject({ ok: false, reason: 'invalid', field: 'avgInsuredSalary' });
    }
  });
  it('rejects salaries too large to calculate exactly (no Infinity, no precision loss)', () => {
    for (const avgInsuredSalary of [1e307, Number.MAX_VALUE, 1e15]) {
      expect(run({ avgInsuredSalary })).toMatchObject({ ok: false, reason: 'invalid' });
    }
    // Guard: salary in cents x 8 tenths x 9 months must be a safe integer.
    const maxCents = Math.floor(Number.MAX_SAFE_INTEGER / 72);
    const below = unemploymentBenefit({ ...base, avgInsuredSalary: maxCents / 100, dependants: 2, age45AtExit: true });
    expect(below.ok).toBe(true);
    if (below.ok) {
      for (const v of [below.monthlyBase, below.monthlySupplement, below.monthly, below.total]) expect(Number.isFinite(v)).toBe(true);
      expect(below.total).toBe((maxCents * 72) / 1000);
    }
    expect(run({ avgInsuredSalary: (maxCents + 1) / 100 })).toMatchObject({ ok: false, reason: 'invalid' });
  });
  it('invalid inputs', () => {
    for (const avgInsuredSalary of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(run({ avgInsuredSalary })).toMatchObject({ ok: false, reason: 'invalid' });
    }
    for (const dependants of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(run({ dependants })).toMatchObject({ ok: false, reason: 'invalid', field: 'dependants' });
    }
  });
});
