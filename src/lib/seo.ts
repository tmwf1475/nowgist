import { INCOME_LABELS, countyName, joinList, labels } from './labels';
import type { Locale } from './i18n/format';
import type { IncomeBand, Subsidy } from './schema';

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
  'labor-insurance-old-age-benefit': '勞保老年給付',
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
  'emergency-relief': '急難紓困',
  'special-circumstances-family-assistance': '特殊境遇家庭扶助',
  // education
  'student-loan-tuition': '就學貸款',
  'college-disadvantaged-student-grant': '大專校院弱勢學生助學金',
  'tuition-waiver-low-income-students': '低收入戶及中低收入戶學雜費減免',
  // other
  'culture-coin-2026': '文化幣',
  'public-flu-vaccine-2026': '公費流感疫苗',
  'free-cancer-screening': '免費癌症篩檢',
  'hpv-school-vaccine': '國中生公費 HPV 疫苗',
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

type Names = Record<string, string>;
const expiredMark = (s: TitleInput) => (s.expired ? '（已截止）' : '');

/**
 * Title labels from least to most specific: search name (or name); plus agency; the full official
 * name; the search name plus the id. Used only to break collisions.
 */
function labelAt(s: TitleInput, level: number, names: Names): string {
  const shown = names[s.id] ?? s.name;
  if (level === 0) return `${shown}${expiredMark(s)}`;
  if (level === 1) return `${shown}（${s.agency}）${expiredMark(s)}`;
  if (level === 2) return `${s.name}${expiredMark(s)}`;
  return `${shown}（${s.id}）${expiredMark(s)}`;
}

/** Search-friendly page title for one subsidy (without cross-page disambiguation). */
export function subsidyTitle(s: TitleInput, names: Names = SEARCH_NAMES): string {
  return pickTitle(labelAt(s, 0, names));
}

/**
 * Titles for every subsidy, unique across the set. Colliding subsidies step to a more specific
 * label (agency, then full official name, then id); throws only if titles still collide.
 */
export function subsidyTitles(list: TitleInput[], names: Names = SEARCH_NAMES): Map<string, string> {
  const level = list.map(() => 0);
  for (;;) {
    const titles = list.map((s, i) => pickTitle(labelAt(s, level[i], names)));
    const count = new Map<string, number>();
    for (const t of titles) count.set(t, (count.get(t) ?? 0) + 1);
    const colliding = titles.flatMap((t, i) => (count.get(t)! > 1 ? [i] : []));
    if (colliding.length === 0) return new Map(list.map((s, i) => [s.id, titles[i]]));
    const bumpable = colliding.filter((i) => level[i] < 3);
    if (bumpable.length === 0) throw new Error(`duplicate subsidy titles: ${colliding.map((i) => list[i].id).join(', ')}`);
    for (const i of bumpable) level[i] += 1;
  }
}

export const DESCRIPTION_MAX_CHARS = 110;
const DESCRIPTION_MAX_CHARS_EN = 200;

/** Meta description: the summary, trimmed at a sentence or clause boundary when it is too long. Nothing is added. */
export function subsidyDescription(s: Pick<Subsidy, 'summary'>, locale: Locale = 'zh'): string {
  const text = s.summary.trim();
  const chars = [...text];
  const max = locale === 'en' ? DESCRIPTION_MAX_CHARS_EN : DESCRIPTION_MAX_CHARS;
  if (chars.length <= max) return text;
  const head = chars.slice(0, max);
  if (locale === 'en') {
    const cut = head.join('');
    return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`;
  }
  const lastIndex = (marks: string) => {
    for (let i = head.length - 1; i >= 0; i -= 1) if (marks.includes(head[i])) return i;
    return -1;
  };
  const sentence = lastIndex('。！？');
  if (sentence >= 0) return head.slice(0, sentence + 1).join('');
  const clause = lastIndex('，、：；）');
  if (clause >= 0) return `${head.slice(0, head[clause] === '）' ? clause + 1 : clause).join('')}…`;
  return `${head.slice(0, max - 1).join('')}…`;
}

/** English page titles: the translated name, with the agency added where two names collide. */
export function subsidyTitlesEn(list: TitleInput[]): Map<string, string> {
  const count = new Map<string, number>();
  for (const s of list) count.set(s.name, (count.get(s.name) ?? 0) + 1);
  return new Map(list.map((s) => [s.id, `${s.name}${count.get(s.name)! > 1 ? ` (${s.agency})` : ''}${s.expired ? ' (closed)' : ''}${BRAND}`]));
}

export const NO_ELIGIBILITY_TEXT = '資格條件請見官方公告（待確認）';
export const noEligibilityText = (locale: Locale = 'zh') =>
  locale === 'en' ? 'See the official announcement for eligibility (to be confirmed).' : NO_ELIGIBILITY_TEXT;

/**
 * Subsidies whose age rule is defined by birth date, alternative paths or sub-groups in the source,
 * so minAge/maxAge are only an approximation for the checker. The manualChecks carry the exact rule;
 * the page renders no age sentence for them.
 */
export const AGE_SENTENCE_SUPPRESSED = new Set([
  'culture-coin-2026', // 13-22歲 defined by birth dates (93/1/1-102/12/31)
  'kaohsiung-chongyang-respect-elder-gift', // 年滿六十五歲或原住民年滿五十五歲, counted to year end; minAge 55 is the lowest path
  'public-pneumococcal-vaccine-adult', // minAge 19 is only the high-risk band; 65+ and 55-64 原住民 are other groups
]);

type SentenceInput = Pick<Subsidy, 'eligibility'> & Partial<Pick<Subsidy, 'id' | 'evidence'>>;

/** Age quotes that define age by birth date, year end, or alternatives (或, 之一) cannot be restated as a plain range. */
const AGE_QUOTE_UNSAFE = /或|之一|出生|12\s*月\s*31\s*日|十二月三十一日/;

export const AGE_QUOTE_PREFIX = '年齡條件（官方原文）：';

export function ageSentenceSuppressed(s: SentenceInput): boolean {
  if (s.id && AGE_SENTENCE_SUPPRESSED.has(s.id)) return true;
  return (s.evidence ?? []).some((e) => (e.field === 'minAge' || e.field === 'maxAge') && AGE_QUOTE_UNSAFE.test(e.quote));
}

/** Does the quote state this income band in so many words (低收入戶 not as part of 中低收入戶)? */
function quoteStatesBand(quote: string, band: IncomeBand): boolean {
  if (band === 'low') return /(^|[^中])低收入戶/.test(quote);
  return quote.includes(INCOME_LABELS[band]);
}

/** Income bands are shown only when an incomeBands evidence quote names every listed band. */
export function incomeSentenceAllowed(s: SentenceInput): boolean {
  const bands = s.eligibility.incomeBands ?? [];
  const quotes = (s.evidence ?? []).filter((e) => e.field === 'incomeBands').map((e) => e.quote);
  return bands.length > 0 && bands.every((b) => quotes.some((q) => quoteStatesBand(q, b)));
}

/** manualChecks that start with 【 (English: "[Notice") are law-change notices, not eligibility conditions. */
export const isLawChangeNotice = (check: string) => check.startsWith('【') || check.startsWith('[Notice');

/** The official age wording, for subsidies whose age rule a plain range would misstate. */
export function ageQuotes(s: SentenceInput): string[] {
  if (!ageSentenceSuppressed(s)) return [];
  return [...new Set((s.evidence ?? []).filter((x) => x.field === 'minAge' || x.field === 'maxAge').map((x) => x.quote))];
}

export function lawChangeNotices(s: Pick<Subsidy, 'eligibility'>): string[] {
  return (s.eligibility.manualChecks ?? []).filter(isLawChangeNotice);
}

/**
 * The structured eligibility as plain sentences, using only fields that are present and safe to
 * restate. minAge means age >= minAge and maxAge means age <= maxAge (eligibility.ts), written as
 * 年滿 X 歲 / 未滿 maxAge+1 歲. An absent field produces no sentence: absence means "not recorded",
 * not "no restriction". The checker's coarse statuses are not shown (not an eligibility fact).
 */
export function eligibilitySentences(s: SentenceInput, locale: Locale = 'zh'): string[] {
  const e = s.eligibility;
  const en = locale === 'en';
  const out: string[] = [];
  if (!ageSentenceSuppressed(s)) {
    if (e.minAge !== undefined && e.maxAge !== undefined) {
      out.push(en ? `Aged ${e.minAge} or over and under ${e.maxAge + 1}` : `年滿 ${e.minAge} 歲、未滿 ${e.maxAge + 1} 歲`);
    } else if (e.minAge !== undefined) out.push(en ? `Aged ${e.minAge} or over` : `年滿 ${e.minAge} 歲`);
    else if (e.maxAge !== undefined) out.push(en ? `Under ${e.maxAge + 1}` : `未滿 ${e.maxAge + 1} 歲`);
  } else if (!en) {
    // The plain range would mislead, so show the source's own age wording instead.
    // English pages render ageQuotes() themselves: the quote stays Chinese and needs its own lang.
    for (const q of ageQuotes(s)) out.push(`${AGE_QUOTE_PREFIX}「${q}」`);
  }
  if (e.counties && e.counties.length > 0) {
    out.push(`${en ? 'Areas: ' : '適用縣市：'}${joinList(e.counties.map((c) => countyName(c, locale)), locale)}`);
  }
  if (incomeSentenceAllowed(s)) {
    out.push(`${en ? 'Income groups: ' : '適用所得級距：'}${joinList(e.incomeBands!.map((x) => labels(locale).income[x]), locale)}`);
  }
  if (e.requiresChildren === true) out.push(en ? 'Must have children' : '需有子女');
  if (e.requiresRenting === true) out.push(en ? 'Must be renting' : '需為租屋者');
  for (const m of e.manualChecks ?? []) if (!isLawChangeNotice(m)) out.push(`${en ? 'Check yourself: ' : '須自行確認：'}${m}`);
  return out;
}

/** Label for the official link in 怎麼申請: law-database hosts are 法規原文, anything else 相關連結. */
export function sourceLinkLabel(url: string, locale: Locale = 'zh'): string {
  const law = /(^|\.)(out)?laws?\d*\./.test(new URL(url).host);
  if (locale === 'en') return law ? 'Legal text' : 'Related link';
  return law ? '法規原文' : '相關連結';
}
