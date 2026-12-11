/**
 * 失業給付試算（就業保險法第 16 條第 1 項、第 19-1 條）。
 *
 * Every rule here comes from docs/research/unemployment-benefit.md (quotes verified against
 * law.moj.gov.tw). Only articles worded identically in the in-force (111-01-12) and the amended
 * (115-12-02, not yet in force) texts are used. Not computed (see the research file's Unclear list
 * and the page): start day, referral window, income deductions, early re-employment allowance,
 * extensions, re-claims, rounding, min/max amounts, how age 45 is counted.
 *
 * Amounts are returned unrounded: the law states no rounding rule.
 */

export interface Rule { article: string; quote: string }

const LAW = '就業保險法';

export const RULES = {
  rate: {
    article: `${LAW}第16條第1項`,
    quote: '失業給付按申請人離職辦理本保險退保之當月起前六個月平均月投保薪資百分之六十按月發給，最長發給六個月。但申請人離職辦理本保險退保時已年滿四十五歲或領有社政主管機關核發之身心障礙證明者，最長發給九個月。',
  },
  dependants: {
    article: `${LAW}第19-1條第1項`,
    quote: '被保險人非自願離職退保後，於請領失業給付或職業訓練生活津貼期間，有受其扶養之眷屬者，每一人按申請人離職辦理本保險退保之當月起前六個月平均月投保薪資百分之十加給給付或津貼，最多計至百分之二十。',
  },
  dependantsDef: {
    article: `${LAW}第19-1條第2項`,
    quote: '前項所稱受扶養眷屬，指受被保險人扶養之無工作收入之父母、配偶、未成年子女或身心障礙子女。',
  },
} as const satisfies Record<string, Rule>;

// Rates in tenths, from the quotes above: 百分之六十 = 6/10; 百分之十 per dependant = 1/10, 最多計至百分之二十 = 2/10.
const BASE_TENTHS = 6;
const PER_DEPENDANT_TENTHS = 1;
const MAX_SUPPLEMENT_TENTHS = 2;
const MONTHS_DEFAULT = 6; // 最長發給六個月
const MONTHS_EXTENDED = 9; // 已年滿四十五歲或領有…身心障礙證明者，最長發給九個月

export interface UnemploymentInput {
  /** 平均月投保薪資, supplied by the user (the tool does not average monthly figures). */
  avgInsuredSalary: number;
  /** 離職辦理本保險退保時已年滿四十五歲 (answered by the user; the tool does not count age). */
  age45AtExit: boolean;
  /** 領有社政主管機關核發之身心障礙證明 */
  disabled: boolean;
  /** 受扶養眷屬 (第19-1條第2項) count, a non-negative integer. */
  dependants: number;
}

export type UnemploymentResult =
  | {
      ok: true;
      monthlyBase: number;
      dependantsRate: number;
      monthlySupplement: number;
      monthly: number;
      months: 6 | 9;
      total: number;
      rules: Rule[];
    }
  | { ok: false; reason: 'invalid'; field: 'avgInsuredSalary' | 'dependants'; note: string };

/**
 * Largest multiplier applied to the salary in cents: (6 + 2) tenths x 9 months. Every intermediate
 * value must stay a safe integer so the result is exact; larger inputs are rejected as invalid.
 * This is an arithmetic guard only, not a legal bound (the 投保薪資分級表 is not used: see Unclear).
 */
const MAX_FACTOR = (BASE_TENTHS + MAX_SUPPLEMENT_TENTHS) * MONTHS_EXTENDED;

export function unemploymentBenefit(i: UnemploymentInput): UnemploymentResult {
  const s = i.avgInsuredSalary;
  if (!Number.isFinite(s) || s < 1) {
    return { ok: false, reason: 'invalid', field: 'avgInsuredSalary', note: 'avgInsuredSalary must be a finite number of at least 1' };
  }
  const cents = Math.round(s * 100);
  if (!Number.isSafeInteger(cents * MAX_FACTOR)) {
    return { ok: false, reason: 'invalid', field: 'avgInsuredSalary', note: 'avgInsuredSalary is too large to calculate exactly' };
  }
  if (cents / 100 !== s) {
    return { ok: false, reason: 'invalid', field: 'avgInsuredSalary', note: 'avgInsuredSalary must have at most two decimal places' };
  }
  if (!Number.isInteger(i.dependants) || i.dependants < 0) {
    return { ok: false, reason: 'invalid', field: 'dependants', note: 'dependants must be a non-negative integer' };
  }
  const supTenths = Math.min(i.dependants * PER_DEPENDANT_TENTHS, MAX_SUPPLEMENT_TENTHS);
  const months = i.age45AtExit || i.disabled ? MONTHS_EXTENDED : MONTHS_DEFAULT;
  // Integer cents x integer tenths (x months) stay exact; one final division by 1000 (10 for tenths,
  // 100 for cents) gives the decimal result without float noise.
  const val = (tenths: number, m = 1) => (cents * tenths * m) / 1000;
  return {
    ok: true,
    monthlyBase: val(BASE_TENTHS),
    dependantsRate: supTenths / 10,
    monthlySupplement: val(supTenths),
    monthly: val(BASE_TENTHS + supTenths),
    months,
    total: val(BASE_TENTHS + supTenths, months),
    rules: [RULES.rate, RULES.dependants, RULES.dependantsDef],
  };
}
