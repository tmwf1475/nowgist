import { INCOME_LABELS, STATUS_LABELS } from './labels';
import type { Subsidy } from './schema';

type TitleInput = Pick<Subsidy, 'id' | 'name' | 'agency'> & { expired?: boolean };

/**
 * The name people type into a search engine, for popular subsidies whose official name is long or
 * bureaucratic. Presentation only: every entry uses words from that subsidy's own name, summary or
 * agency (checked by tests/seo.test.ts), or is the standard common name of exactly the same benefit
 * (small allowlist in the test). Never a number, amount, year or deadline.
 */
export const SEARCH_NAMES: Record<string, string> = {
  // housing
  'central-rent-subsidy-300b': '中央擴大租金補貼',
  'disability-rent-and-home-loan-subsidy': '身心障礙者房屋租金補貼',
  'self-purchase-housing-loan-interest-subsidy': '自購住宅貸款利息補貼',
  // family and birth
  'childcare-allowance-under-2': '育兒津貼',
  'childcare-subsidy-under-2': '托育補助',
  'birth-grant': '生育補助',
  'labor-insurance-maternity-benefit': '勞保生育給付',
  'parental-leave-allowance': '育嬰留職停薪津貼',
  'public-prenatal-checkups': '公費產檢',
  'taipei-birth-subsidy': '臺北市生育補助',
  'newtaipei-birth-subsidy': '新北市生育獎勵金',
  'taoyuan-birth-subsidy': '桃園市生育津貼',
  'taichung-birth-subsidy': '臺中市生育津貼',
  'tainan-birth-subsidy': '臺南市生育獎勵金',
  'kaohsiung-birth-subsidy': '高雄市生育津貼',
  // employment
  'unemployment-benefit': '失業給付',
  'micro-startup-phoenix-loan': '鳳凰貸款',
  'charge-up-in-service-training': '充電起飛計畫',
  // labor / national pension and old age
  'labor-insurance-old-age-benefit': '勞保老年年金',
  'labor-insurance-disability-benefit': '勞保失能給付',
  'labor-insurance-death-benefit': '勞保死亡給付',
  'labor-pension-retirement-benefit': '勞工退休金（勞退新制）',
  'national-pension-old-age-annuity': '國民年金老年年金',
  'national-pension-disability-annuity': '國民年金身心障礙年金',
  'national-pension-survivor-annuity': '國民年金遺屬年金',
  'long-term-care-services': '長照服務',
  'mid-low-income-elderly-living-allowance': '中低收入老人生活津貼',
  'old-farmer-allowance': '老農津貼',
  'farmer-health-insurance': '農民健康保險',
  'farmer-occupational-accident-insurance': '農職保',
  'civil-servant-insurance-old-age-benefit': '公教人員保險養老給付',
  // low income, health insurance and others
  'low-income-living-assistance': '低收入戶生活扶助',
  'low-income-nhi-premium-subsidy': '低收入戶與中低收入戶健保費補助',
  'nhi-premium-government-subsidy': '健保保費政府補助',
  'emergency-relief': '急難紓困',
  'special-circumstances-family-assistance': '特殊境遇家庭扶助',
  // education
  'student-loan-tuition': '就學貸款',
  'college-disadvantaged-student-grant': '弱勢學生助學金',
  'tuition-waiver-low-income-students': '低收入戶及中低收入戶學雜費減免',
  // other
  'culture-coin-2026': '文化幣',
  'public-flu-vaccine-2026': '公費流感疫苗',
  'free-cancer-screening': '免費癌症篩檢',
  'hpv-school-vaccine': '公費 HPV 疫苗',
  'home-appliance-replacement-subsidy': '家電汰舊換新節能補助',
};

const WIDE = /[\p{Script=Han}　-〿＀-￯]/u;

/** Display width: CJK characters, CJK punctuation and full-width forms count 2, everything else 1. */
export function displayWidth(text: string): number {
  let w = 0;
  for (const ch of text) w += WIDE.test(ch) ? 2 : 1;
  return w;
}

export const TITLE_MAX_WIDTH = 120;
const BRAND = ' | NowGist';

function titleCandidates(label: string): string[] {
  return [`${label}｜誰能領、領多少、怎麼申請${BRAND}`, `${label}｜資格、金額、申請${BRAND}`, `${label}${BRAND}`];
}

function pickTitle(label: string): string {
  const options = titleCandidates(label);
  return options.find((t) => displayWidth(t) <= TITLE_MAX_WIDTH) ?? options[options.length - 1];
}

function baseLabel(s: TitleInput): string {
  return `${SEARCH_NAMES[s.id] ?? s.name}${s.expired ? '（已截止）' : ''}`;
}

/** Search-friendly page title for one subsidy (without cross-page disambiguation). */
export function subsidyTitle(s: TitleInput): string {
  return pickTitle(baseLabel(s));
}

/**
 * Titles for every subsidy, unique across the set: when two subsidies would share a title, each of
 * them gets its agency added to the label.
 */
export function subsidyTitles(list: TitleInput[]): Map<string, string> {
  const base = new Map(list.map((s) => [s.id, subsidyTitle(s)]));
  const counts = new Map<string, number>();
  for (const t of base.values()) counts.set(t, (counts.get(t) ?? 0) + 1);
  const out = new Map<string, string>();
  for (const s of list) {
    const t = base.get(s.id)!;
    out.set(s.id, counts.get(t)! > 1 ? pickTitle(`${SEARCH_NAMES[s.id] ?? s.name}（${s.agency}）${s.expired ? '（已截止）' : ''}`) : t);
  }
  const seen = new Set<string>();
  for (const [id, t] of out) {
    if (seen.has(t)) throw new Error(`duplicate subsidy title for ${id}: ${t}`);
    seen.add(t);
  }
  return out;
}

export const DESCRIPTION_MAX_CHARS = 110;

/** Meta description: the summary, trimmed at a sentence or clause boundary when it is too long. Nothing is added. */
export function subsidyDescription(s: Pick<Subsidy, 'summary'>): string {
  const text = s.summary.trim();
  const chars = [...text];
  if (chars.length <= DESCRIPTION_MAX_CHARS) return text;
  const head = chars.slice(0, DESCRIPTION_MAX_CHARS);
  const lastIndex = (marks: string) => {
    for (let i = head.length - 1; i >= 0; i -= 1) if (marks.includes(head[i])) return i;
    return -1;
  };
  const sentence = lastIndex('。！？；');
  if (sentence >= 0) return head.slice(0, sentence + 1).join('');
  const clause = lastIndex('，、：）');
  if (clause >= 0) return `${head.slice(0, head[clause] === '）' ? clause + 1 : clause).join('')}…`;
  return `${head.slice(0, DESCRIPTION_MAX_CHARS - 1).join('')}…`;
}

export const NO_ELIGIBILITY_TEXT = '資格條件請見官方公告（待確認）';

/**
 * The structured eligibility as plain sentences, using only fields that are present. Wording
 * follows the checker in eligibility.ts (minAge: age >= minAge; maxAge: age <= maxAge). An absent
 * field produces no sentence: absence means "not recorded", not "no restriction".
 */
export function eligibilitySentences(s: Pick<Subsidy, 'eligibility'>): string[] {
  const e = s.eligibility;
  const out: string[] = [];
  if (e.minAge !== undefined && e.maxAge !== undefined) out.push(`年齡需滿 ${e.minAge} 歲、且在 ${e.maxAge} 歲以下`);
  else if (e.minAge !== undefined) out.push(`年齡需滿 ${e.minAge} 歲`);
  else if (e.maxAge !== undefined) out.push(`年齡需在 ${e.maxAge} 歲以下`);
  if (e.counties && e.counties.length > 0) out.push(`適用縣市：${e.counties.join('、')}`);
  if (e.statuses && e.statuses.length > 0) out.push(`適用身分：${e.statuses.map((x) => STATUS_LABELS[x]).join('、')}`);
  if (e.incomeBands && e.incomeBands.length > 0) out.push(`適用所得級距：${e.incomeBands.map((x) => INCOME_LABELS[x]).join('、')}`);
  if (e.requiresChildren === true) out.push('需有子女');
  if (e.requiresRenting === true) out.push('需為租屋者');
  for (const m of e.manualChecks ?? []) out.push(`須自行確認：${m}`);
  return out;
}
