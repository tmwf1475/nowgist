import type { Locale } from './i18n/format';

// One bilingual catalogue for page titles, navigation, tool descriptions and search.
export const practical = {
  'taiwan-customs': {
    zh: ['回台灣能帶什麼？入境物品查詢', '查水果、肉品、泡麵、藥品與菸酒，分清檢疫、免稅和申報要求。'],
    en: [
      'What can I bring into Taiwan?',
      'Check fruit, meat, noodles, medicine, tobacco and alcohol before packing.',
    ],
    guides: ['taiwan-duty-free', 'taiwan-cash-limit'],
  },
  'japan-refund': {
    zh: ['日本退稅試算', '輸入同店同日的含稅金額，分開計算一般、輕減稅率、門檻與手續費。'],
    en: [
      'Japan tax refund calculator',
      'Check mixed tax rates, the daily store threshold and the refund after fees.',
    ],
    guides: ['japan-tax-free-refund', 'visit-japan-web'],
  },
  'atm-fees': {
    zh: ['海外 ATM 提款費用比較', '用同一筆外幣金額，對照兩張卡的匯率、發卡行費用與當地提款機收費。'],
    en: [
      'Overseas ATM fee comparison',
      'Compare rates, bank charges and local ATM fees for the same cash amount.',
    ],
    guides: ['atm-abroad-fees', 'japan-payment'],
  },
  'trip-planner': {
    zh: ['出國行前規劃器', '選擇目的地與出發日，安排個人提醒、打包與入境查核清單。'],
    en: [
      'Travel checklist planner',
      'Pick a destination and departure date to plan reminders, packing and entry checks.',
    ],
    guides: ['taiwan-passport', 'power-bank-on-planes', 'lost-passport-abroad'],
  },
  paycheck: {
    zh: ['2027 薪水實領試算', '查整月勞保與就保級距，帶入健保、眷屬、自提與其他扣款，核對薪資單。'],
    en: [
      '2027 Taiwan take-home pay calculator',
      'Check full-month insurance contributions, dependants, voluntary pension savings and deductions.',
    ],
    guides: ['take-home-pay-2027', 'minimum-wage-2027', 'nhi-premium-share-employer-employee'],
  },
  'leave-planner': {
    zh: ['2027 連假請假規劃器', '選日期範圍與特休預算，依政府辦公日曆找出最長連休和要請假的日期。'],
    en: [
      'Taiwan holiday planner for 2027',
      'Find long breaks within a leave budget using the government office calendar.',
    ],
    guides: ['holidays-2027', 'leave-planning-2027'],
  },
  'family-budget': {
    zh: ['生育與育兒補助整合試算', '比較六都生育獎勵、中央生育補助和每月育兒或送托金額。'],
    en: [
      'Birth and childcare budget',
      'Separate one-off city grants and national benefits from monthly childcare support.',
    ],
    guides: ['newborn-checklist', 'parental-leave-allowance-2027'],
  },
  'rent-support': {
    zh: ['2026 租金補貼資格與金額試算', '按租屋地、平均所得及家庭條件，核對 115 年度一般方案的級距與加碼上限。'],
    en: [
      '2026 Taiwan rent subsidy estimator',
      'Check income and rent limits, household tiers and supplements under the 2026 general rules.',
    ],
    guides: ['rent-subsidy-how-to'],
  },
} as const;
export type PracticalId = keyof typeof practical;
export const practicalIds = Object.keys(practical) as PracticalId[];
export function practicalLabels(locale: Locale) {
  return Object.fromEntries(
    practicalIds.map((id) => {
      const [name, desc] = practical[id][locale];
      return [id, { name, desc }];
    }),
  );
}
