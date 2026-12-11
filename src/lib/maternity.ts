/**
 * 勞保生育給付試算（勞工保險條例第 19、31、32、76-1 條；施行細則第 55 條）與
 * 育嬰留職停薪津貼試算（就業保險法第 19-2 條，民國 111 年 1 月 12 日修正之現行條文；
 * 育嬰留職停薪薪資補助要點第五點）。
 *
 * Every rule here comes from docs/research/maternity-benefits.md (quotes verified against
 * law.moj.gov.tw, laws.mol.gov.tw and bli.gov.tw). Anything that file lists as Unclear is not
 * computed: multiple births, the 勞工生育補助 top-up, 第19條第4項 for insured periods under one
 * year (returned as needs-review), part months, rounding of the 育嬰 amounts, the 投保薪資分級表,
 * and the amended (115-12-02, not yet in force) 就業保險法 rules.
 */

export interface Rule { article: string; quote: string }

const LI = '勞工保險條例';
const LI_RULES = '勞工保險條例施行細則';
const EI = '就業保險法';
const SUBSIDY = '育嬰留職停薪薪資補助要點';

/** Rules the calculations use (returned in results). */
export const RULES = {
  maternityEligibility: {
    article: `${LI}第31條第1項第1款、第2款`,
    quote: '被保險人合於左列情形之一者，得請領生育給付：一、參加保險滿二百八十日後分娩者。二、參加保險滿一百八十一日後早產者。',
  },
  maternityStandard: {
    article: `${LI}第32條第1項第2款`,
    quote: '二、被保險人分娩或早產者，除給與分娩費外，並按其平均月投保薪資一次給與生育補助費六十日。',
  },
  maternityStopped: {
    article: `${LI}第76-1條`,
    quote: '本條例第二條、第三十一條、第三十二條及第三十九條至第五十二條有關生育給付分娩費及普通事故保險醫療給付部分，於全民健康保險施行後，停止適用。',
  },
  dailyUnit: {
    article: `${LI}第19條第3項第2款`,
    quote: '二、其他現金給付之平均月投保薪資：按被保險人發生保險事故之當月起前六個月之實際月投保薪資平均計算；其以日為給付單位者，以平均月投保薪資除以三十計算。',
  },
  rounding: {
    article: `${LI_RULES}第55條`,
    quote: '保險給付金額以新臺幣元為單位，角以下四捨五入。',
  },
  parentalRate: {
    article: `${EI}第19-2條第1項（民國111年1月12日修正之現行條文）`,
    quote: '育嬰留職停薪津貼，以被保險人育嬰留職停薪之當月起前六個月平均月投保薪資百分之六十計算，於被保險人育嬰留職停薪期間，按月發給津貼，每一子女合計最長發給六個月。',
  },
  subsidyScope: {
    article: `${SUBSIDY}第四點（勞動部行政規則，非法律）`,
    quote: '四、本要點之補助對象，為依就業保險法第十一條第一項第四款及第十九條之二等規定請領育嬰留職停薪津貼（以下簡稱育嬰津貼）之被保險人。',
  },
  subsidyRate: {
    article: `${SUBSIDY}第五點（勞動部行政規則，非法律）`,
    quote: '五、本補助由勞保局按育嬰津貼所依據之平均月投保薪資百分之二十計算後，與育嬰津貼合併發給。',
  },
} as const satisfies Record<string, Rule>;

/** Provisions shown on the page or in notes but not used in any arithmetic. */
export const INFO = {
  underOneYear: {
    article: `${LI}第19條第4項`,
    quote: '第二項保險給付標準之計算，於保險年資未滿一年者，依其實際加保月數按比例計算；未滿三十日者，以一個月計算。',
  },
  oneScheme: {
    article: `${LI}第32條第3項`,
    quote: '被保險人同時符合相關社會保險生育給付或因軍公教身分請領國家給與之生育補助請領條件者，僅得擇一請領。但農民健康保險者，不在此限。',
  },
  maternityTimeLimit: {
    article: `${LI}第30條`,
    quote: '領取保險給付之請求權，自得請領之日起，因五年間不行使而消滅。',
  },
  parentalConditions: {
    article: `${EI}第11條第1項第4款（現行條文，即111年1月12日修正之版本）`,
    quote: '四、育嬰留職停薪津貼：被保險人之保險年資合計滿一年以上，子女滿三歲前，依性別工作平等法之規定，辦理育嬰留職停薪。',
  },
  parentalMultiChild: {
    article: `${EI}第19-2條第2項（民國111年1月12日修正之現行條文）`,
    quote: '前項津貼，於同時撫育子女二人以上之情形，以發給一人為限。',
  },
  /** 勞工生育補助要點 case for insured women who do not meet the 第31條 days (shown on the not-eligible path). */
  topUpNoDays: {
    article: '勞工生育補助要點第四點（二）',
    quote: '（二） 在勞工保險有效期間分娩或早產，未合於本條例第三十一條第一項第一款或第二款規定而無法請領生育給付，且未符合本條例第三十二條第三項所定相關社會保險生育給付或因軍公教身分請領國家給與之生育補助請領條件。',
  },
  topUpNoDaysAmount: {
    article: '勞工生育補助要點第五點（二）',
    quote: '（二） 前點第一項第二款之補助對象：發給十萬元。',
  },
  /** Back the page's statement that 勞動部 issued both 要點 (not rendered). */
  topUpIssuer: {
    article: '勞工生育補助要點第一點',
    quote: '一、勞動部（以下簡稱本部）為執行「我國少子女化對策計畫」，鼓勵國人生育，減輕家庭育兒經濟負擔，以發給勞工生育補助（以下簡稱本補助）予以協助，特訂定本要點。',
  },
  subsidyIssuer: {
    article: `${SUBSIDY}第一點`,
    quote: '一、勞動部（以下簡稱本部）為落實「國家跟你一起養」政策，提升就業保險法之被保險人於育嬰留職停薪期間之生活，加強經濟安全，以發給育嬰留職停薪薪資補助（以下簡稱本補助）予以協助，特訂定本要點。',
  },
  parentalTimeLimit: {
    article: `${EI}第24條`,
    quote: '領取保險給付之請求權，自得請領之日起，因二年間不行使而消滅。',
  },
} as const satisfies Record<string, Rule>;

/** Official pages linked from the tool (single source for the page frontmatter and its script). */
export const SOURCE_URLS = {
  li: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001',
  liRules: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050002',
  ei: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021',
  eiOld: 'https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021',
  subsidy: 'https://laws.mol.gov.tw/FLAW/FLAWDAT0202.aspx?id=FL096621',
  topUp: 'https://www.bli.gov.tw/0109619.html',
  bliM: 'https://www.bli.gov.tw/0004845.html',
  bliMCalc: 'https://www.bli.gov.tw/0100393.html',
  bliP: 'https://www.bli.gov.tw/0015727.html',
  bliPCalc: 'https://www.bli.gov.tw/0100408.html',
  gov: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=S0070001',
  farmer: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0050084',
} as const;

/** `field` names the offending input for reason 'invalid'; it is null for the other reasons. */
export type Fail = {
  ok: false;
  reason: 'invalid' | 'needs-review' | 'not-eligible';
  field: 'salary' | 'event' | 'months' | null;
  note: string;
};

/** Salary in integer cents, or a Fail. `maxFactor` is the largest integer the cents are multiplied by. */
function salaryCents(s: number, maxFactor: number, extra = 0): number | Fail {
  if (!Number.isFinite(s) || s < 1) {
    return { ok: false, reason: 'invalid', field: 'salary', note: 'avgInsuredSalary must be a finite number of at least 1' };
  }
  const cents = Math.round(s * 100);
  // Arithmetic guard only (every intermediate value must stay a safe integer), not a legal bound:
  // the 投保薪資分級表 is not used (research file, Unclear #11).
  if (!Number.isSafeInteger(cents * maxFactor + extra)) {
    return { ok: false, reason: 'invalid', field: 'salary', note: 'avgInsuredSalary is too large to calculate exactly' };
  }
  if (cents / 100 !== s) {
    return { ok: false, reason: 'invalid', field: 'salary', note: 'avgInsuredSalary must have at most two decimal places' };
  }
  return cents;
}

// ---------------------------------------------------------------- (A) 勞保生育給付

const MATERNITY_DAYS = 60; // 生育補助費六十日 (第32條第1項第2款)
const DAILY_DIVISOR = 30; // 以平均月投保薪資除以三十計算 (第19條第3項第2款)
const HALF_YUAN_CENTS = 50; // 角以下四捨五入 (施行細則第55條): round half up to whole 元

export interface MaternityInput {
  /** 平均月投保薪資, supplied by the user (the tool does not average monthly figures). */
  avgInsuredSalary: number;
  /**
   * 分娩 or 早產 by the insured woman herself. Spouse cases and 流產 are not computed: under
   * 第32條第1項第1款 they were paid only the 分娩費 (流產 減半), and 第76-1條 stopped the 分娩費 after
   * 全民健康保險; 勞保局 0004844 and FAQ 6 (0102655) state these cases are not payable.
   */
  event: 'birth' | 'premature';
  /** User's answer: 參加保險滿二百八十日 (分娩) / 滿一百八十一日 (早產) before the event (第31條). */
  insuredDaysMet: boolean;
  /** User's answer: 保險年資已滿一年 (第19條第4項 may apply otherwise; Unclear #8). */
  insuredFullYear: boolean;
}

export type MaternityResult =
  | { ok: true; days: 60; exact: number; amount: number; rules: Rule[] }
  | Fail;

export function maternityBenefit(i: MaternityInput): MaternityResult {
  const cents = salaryCents(i.avgInsuredSalary, MATERNITY_DAYS, HALF_YUAN_CENTS);
  if (typeof cents !== 'number') return cents;
  if (i.event !== 'birth' && i.event !== 'premature') {
    return { ok: false, reason: 'invalid', field: 'event', note: 'event must be birth (分娩) or premature (早產)' };
  }
  if (!i.insuredDaysMet) {
    return {
      ok: false,
      reason: 'not-eligible',
      field: null,
      note: i.event === 'birth'
        ? '勞工保險條例第31條第1項第1款: 參加保險滿二百八十日後分娩 is required'
        : '勞工保險條例第31條第1項第2款: 參加保險滿一百八十一日後早產 is required',
    };
  }
  if (!i.insuredFullYear) {
    return {
      ok: false,
      reason: 'needs-review',
      field: null,
      note: '勞工保險條例第19條第4項 (保險年資未滿一年者，依其實際加保月數按比例計算) may apply; no official page says whether it applies to 生育給付',
    };
  }
  // cents x 60 days / 30 is an exact integer (60 is a multiple of 30).
  const exactCents = (cents * MATERNITY_DAYS) / DAILY_DIVISOR;
  return {
    ok: true,
    days: MATERNITY_DAYS,
    exact: exactCents / 100,
    amount: Math.floor((exactCents + HALF_YUAN_CENTS) / 100),
    rules: [RULES.maternityEligibility, RULES.maternityStandard, RULES.maternityStopped, RULES.dailyUnit, RULES.rounding],
  };
}

// ---------------------------------------------------------------- (B) 育嬰留職停薪津貼

const LAW_PCT = 60; // 百分之六十 (第19-2條第1項)
const SUBSIDY_PCT = 20; // 百分之二十 (要點第五點)
const MAX_MONTHS = 6; // 每一子女合計最長發給六個月 (第19-2條第1項)

export interface ParentalInput {
  /** 平均月投保薪資, supplied by the user. */
  avgInsuredSalary: number;
  /** Whole months of leave, 1..6 (part months are not supported). */
  months: number;
}

export type ParentalResult =
  | {
      ok: true;
      monthlyLaw: number;
      monthlySubsidy: number;
      monthly: number;
      months: number;
      totalLaw: number;
      totalSubsidy: number;
      total: number;
      rules: Rule[];
    }
  | Fail;

export function parentalLeaveAllowance(i: ParentalInput): ParentalResult {
  const cents = salaryCents(i.avgInsuredSalary, (LAW_PCT + SUBSIDY_PCT) * MAX_MONTHS);
  if (typeof cents !== 'number') return cents;
  if (!Number.isInteger(i.months) || i.months < 1 || i.months > MAX_MONTHS) {
    return { ok: false, reason: 'invalid', field: 'months', note: 'months must be a whole number from 1 to 6' };
  }
  // Integer cents x integer percent (x months) stay exact; one division by 10000 (100 for percent,
  // 100 for cents). No rounding: the law states none for this allowance (research file, Unclear #7).
  const val = (pct: number, m = 1) => (cents * pct * m) / 10000;
  return {
    ok: true,
    monthlyLaw: val(LAW_PCT),
    monthlySubsidy: val(SUBSIDY_PCT),
    monthly: val(LAW_PCT + SUBSIDY_PCT),
    months: i.months,
    totalLaw: val(LAW_PCT, i.months),
    totalSubsidy: val(SUBSIDY_PCT, i.months),
    total: val(LAW_PCT + SUBSIDY_PCT, i.months),
    rules: [RULES.parentalRate, RULES.subsidyScope, RULES.subsidyRate],
  };
}
