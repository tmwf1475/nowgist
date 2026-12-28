import { guideHref, sitePrefix } from './guides-href';
import type { Locale } from './i18n/format';

/** Destination and topic groupings for travel guides: hub pages, filters, search and related links. */
export const TOPICS = {
  entry: '簽證與入境',
  customs: '海關與行李',
  money: '金錢與退稅',
  transport: '交通與自駕',
  rights: '機票住宿權益',
  safety: '安全、保險與健康',
  local: '當地規定與景點',
  connect: '上網與通訊',
  holiday: '連假與行事曆',
  tax: '稅務與發票',
  labor: '勞工與薪資',
  fraud: '防詐與數位安全',
  admin: '證件與行政手續',
  finance: '保險與理財',
  health: '健保與醫療制度',
  education: '教育與考試',
  consumer: '消費與節費',
  housing: '租屋與居住',
  senior: '銀髮與長照',
  vehicle: '交通與車輛',
  disaster: '防災與緊急應變',
  family: '婚姻、繼承與家庭',
  newcomer: '新住民與外籍人士',
  pets: '寵物與動物',
  tech: '手機、網路與軟體',
  parenting: '嬰幼兒與育兒',
  legal: '法律與權益',
  culture: '歷史、文化與禮俗',
  nature: '自然與科學',
} as const;
export type Topic = keyof typeof TOPICS;
const TOPICS_EN: Record<Topic, string> = {
  entry: 'Visas and entry',
  customs: 'Customs and baggage',
  money: 'Money and tax refunds',
  transport: 'Transport and driving',
  rights: 'Flight and hotel rights',
  safety: 'Safety, insurance and health',
  local: 'Local rules and sights',
  connect: 'Internet and phones',
  holiday: 'Holidays and calendar',
  tax: 'Tax and invoices',
  labor: 'Work and pay',
  fraud: 'Scams and online safety',
  admin: 'Documents and administration',
  finance: 'Insurance and money',
  health: 'Health insurance and care system',
  education: 'Education and exams',
  consumer: 'Shopping and bills',
  housing: 'Renting and housing',
  senior: 'Seniors and long-term care',
  vehicle: 'Vehicles and road rules',
  disaster: 'Disaster and emergency',
  family: 'Marriage, inheritance and family',
  newcomer: 'New residents and foreigners',
  pets: 'Pets and animals',
  tech: 'Phones, internet and software',
  parenting: 'Babies and parenting',
  legal: 'Law and your rights',
  culture: 'History, culture and customs',
  nature: 'Nature and science',
};
export const topicLabel = (t: Topic, locale: Locale = 'zh'): string => (locale === 'en' ? TOPICS_EN[t] : TOPICS[t]);
export const TOPIC_IDS = Object.keys(TOPICS) as [Topic, ...Topic[]];

/** Topics of the life guides section (生活攻略); every other topic is travel. */
export const LIFE_TOPICS: readonly Topic[] = ['holiday', 'tax', 'labor', 'fraud', 'admin', 'finance', 'health', 'education', 'consumer', 'housing', 'senior', 'vehicle', 'disaster', 'family', 'newcomer', 'pets', 'tech', 'parenting', 'legal', 'culture', 'nature'];
export const isLife = (g: { topic?: Topic }): boolean => LIFE_TOPICS.includes(topicOf(g));
export const travelOnly = <T extends { topic?: Topic }>(guides: readonly T[]) => guides.filter((g) => !isLife(g));
export const lifeOnly = <T extends { topic?: Topic }>(guides: readonly T[]) => guides.filter(isLife);
/** The life section is grouped into a few categories so the menu and hub stay readable as articles grow. */
export const LIFE_GROUPS: readonly { id: string; label: string; en: string; topics: readonly Topic[] }[] = [
  { id: 'work-tax', label: '工作與稅務', en: 'Work and tax', topics: ['labor', 'tax'] },
  { id: 'housing', label: '居住與租屋', en: 'Housing and renting', topics: ['housing'] },
  { id: 'parenting', label: '親子與育兒', en: 'Parenting', topics: ['parenting'] },
  { id: 'family-pets', label: '家庭與寵物', en: 'Family and pets', topics: ['family', 'pets'] },
  { id: 'health', label: '健康與醫療', en: 'Health and medical care', topics: ['health'] },
  { id: 'education', label: '教育與考試', en: 'Education and exams', topics: ['education'] },
  { id: 'senior', label: '銀髮與長照', en: 'Seniors and care', topics: ['senior'] },
  { id: 'vehicle', label: '交通與車輛', en: 'Vehicles and road rules', topics: ['vehicle'] },
  { id: 'money', label: '金錢與消費', en: 'Money and shopping', topics: ['finance', 'consumer'] },
  { id: 'admin', label: '證件與法律手續', en: 'Paperwork and law', topics: ['admin', 'legal', 'newcomer'] },
  { id: 'digital', label: '科技與數位安全', en: 'Tech and digital safety', topics: ['tech', 'fraud'] },
  { id: 'safety', label: '防災與安全', en: 'Disaster and safety', topics: ['disaster'] },
  { id: 'knowledge', label: '歷史、文化與自然', en: 'History, culture and nature', topics: ['culture', 'nature'] },
  { id: 'calendar', label: '連假行事曆', en: 'Holidays', topics: ['holiday'] },
];
/** Larger or popular life categories that also get their own place in the top menu. */
export const FEATURED_LIFE_GROUPS: readonly string[] = ['work-tax', 'housing', 'vehicle'];
/** The life category a guide belongs to, if it is a life guide. */
export const lifeGroupOf = (g: { topic?: Topic }) => LIFE_GROUPS.find((x) => x.topics.includes(topicOf(g)));
/** Categories that have at least one article, each with only its used topics. */
export const usedLifeGroups = (guides: readonly { topic?: Topic }[]) => {
  const used = new Set(guides.map(topicOf));
  return LIFE_GROUPS.map((g) => ({ ...g, topics: g.topics.filter((t) => used.has(t)) })).filter((g) => g.topics.length > 0);
};
export const lifeHref = (locale: Locale = 'zh') => `${sitePrefix(locale)}/life/`;

export interface Destination {
  id: string;
  label: string;
  en: string;
  /** Raw `region` values of the data files that belong here. */
  regions: readonly string[];
}

export const DESTINATIONS: readonly Destination[] = [
  { id: 'japan', label: '日本', en: 'Japan', regions: ['日本'] },
  { id: 'korea', label: '韓國', en: 'South Korea', regions: ['韓國'] },
  { id: 'thailand', label: '泰國', en: 'Thailand', regions: ['泰國'] },
  { id: 'southeast-asia', label: '東南亞', en: 'Southeast Asia', regions: ['東南亞'] },
  { id: 'china-hk-macau', label: '中國・香港・澳門', en: 'China, Hong Kong and Macau', regions: ['港澳中國', '港澳'] },
  { id: 'north-asia', label: '蒙古・俄羅斯', en: 'Mongolia and Russia', regions: ['東北亞'] },
  { id: 'india-middle-east', label: '南亞與中東', en: 'South Asia and Middle East', regions: ['印度中東'] },
  { id: 'europe', label: '歐洲與英國', en: 'Europe and the UK', regions: ['歐洲', '英國'] },
  { id: 'north-america', label: '美國與加拿大', en: 'US and Canada', regions: ['美國', '美加', '加拿大'] },
  { id: 'oceania', label: '紐西蘭與澳洲', en: 'New Zealand and Australia', regions: ['紐澳', '大洋洲'] },
  { id: 'africa-latin-america', label: '非洲與中南美', en: 'Africa and Latin America', regions: ['非洲中南美'] },
  { id: 'taipei', label: '台北景點', en: 'Taipei sights', regions: ['台北'] },
  { id: 'tainan', label: '台南景點', en: 'Tainan sights', regions: ['台南'] },
  { id: 'taichung', label: '台中景點', en: 'Taichung sights', regions: ['台中'] },
  { id: 'kaohsiung', label: '高雄景點', en: 'Kaohsiung sights', regions: ['高雄'] },
  { id: 'new-taipei', label: '新北景點', en: 'New Taipei sights', regions: ['新北'] },
  { id: 'taiwan-sights', label: '台灣其他景點', en: 'Other sights in Taiwan', regions: ['台灣景點'] },
  { id: 'taiwan', label: '台灣出入境', en: 'Leaving and entering Taiwan', regions: ['台灣出入境'] },
  { id: 'general', label: '出國通用須知', en: 'General travel', regions: ['通用', '行李規定', '簽證總整理'] },
];

const FALLBACK = DESTINATIONS[DESTINATIONS.length - 1];

export const destinationOf = (region: string): Destination => DESTINATIONS.find((d) => d.regions.includes(region)) ?? FALLBACK;
export const topicOf = (g: { topic?: Topic }): Topic => g.topic ?? 'local';

export const destinationLabel = (d: Destination, locale: Locale = 'zh') => (locale === 'en' ? d.en : d.label);
export const destinationHref = (id: string, locale: Locale = 'zh') => `${sitePrefix(locale)}/guides/destination/${id}/`;
export const topicHref = (id: Topic, locale: Locale = 'zh') => `${sitePrefix(locale)}/guides/topic/${id}/`;

interface Classified { region: string; topic?: Topic }

/** Only groups that have at least one guide get a page or a link. */
export const usedDestinations = (guides: readonly Classified[]) =>
  DESTINATIONS.filter((d) => travelOnly(guides).some((g) => destinationOf(g.region).id === d.id));
export const usedTopics = (guides: readonly Classified[]) => TOPIC_IDS.filter((t) => guides.some((g) => topicOf(g) === t));
export const hubPaths = (guides: readonly Classified[], locale: Locale = 'zh') => [
  ...(guides.some(isLife) ? [lifeHref(locale)] : []),
  ...usedDestinations(guides).map((d) => destinationHref(d.id, locale)),
  ...usedTopics(guides).map((t) => topicHref(t, locale)),
];

export const featuredGuides = <T extends { slug: string }>(guides: readonly T[]) =>
  FEATURED_SLUGS.flatMap((s) => guides.filter((g) => g.slug === s));

/** Every guide page path, for one language. */
export const guidePaths = (guides: readonly { slug: string }[], locale: Locale = 'zh') => guides.map((g) => guideHref(g.slug, locale));

/** Editor's picks for the home and index pages; slugs that do not exist are skipped. */
export const FEATURED_SLUGS = [
  'japan-tax-free-refund', 'visit-japan-web', 'power-bank-on-planes', 'korea-e-arrival',
  'thailand-arrival-card', 'taiwan-passport-visa-free', 'taiwan-duty-free', 'atm-abroad-fees',
  'europe-ees-etias',
];

interface Related { slug: string; region: string; topic?: Topic; related: string[] }

export const localDestination = (id: string) => ['taipei', 'new-taipei', 'taichung', 'tainan', 'kaohsiung', 'taiwan-sights'].includes(id);

// Slugs are shared across languages. Generic route words and fare numbers
// should not connect unrelated trips on different islands.
const common = new Set('taiwan tourist shuttle line route stops day ticket pass fare fares hours open free rules transport time morning afternoon taipei new tainan taichung kaohsiung trail difficulty tickets from how when what the with and for'.split(' '));
const terms = (slug: string) => new Set(slug.split('-').filter(w => w.length > 2 && !common.has(w) && !/^\d+$/.test(w)));

export function moreLike<T extends Related>(g: T, all: readonly T[], limit = 4): T[] {
  const skip = new Set([g.slug, ...g.related]);
  const dest = destinationOf(g.region).id;
  const words = terms(g.slug);
  const local = localDestination(dest);
  return all.flatMap(x => {
    if (skip.has(x.slug) || isLife(x) !== isLife(g)) return [];
    const other = destinationOf(x.region).id;
    if (local !== localDestination(other)) return [];
    const overlap = [...terms(x.slug)].filter(w => words.has(w)).length;
    const sameTopic = topicOf(x) === topicOf(g);
    if (local && !overlap && (dest === 'taiwan-sights' || other !== dest)) return [];
    if (isLife(g) && words.size && !overlap) return [];
    const score = Math.min(overlap, 4) * 2 + (!isLife(g) && other === dest ? 10 : 0) + Number(sameTopic);
    return score ? [{ x, score }] : [];
  }).sort((a,b) => b.score - a.score || a.x.slug.localeCompare(b.x.slug)).slice(0,limit).map(({ x }) => x);
}

export const META_MAX_CHARS = 110;
/** English needs about twice the characters to say the same thing. */
const META = { zh: { enough: 60, max: META_MAX_CHARS }, en: { enough: 110, max: 200 } } as const;

const displayWidth = (s: string) => [...s].reduce((n, c) => n + (c.codePointAt(0)! > 0x2e80 ? 2 : 1), 0);

/**
 * The text of the page <title>: the guide title, plus the year of its check date when the title names no year
 * and the whole title still fits a search result line (about 30 Chinese characters). The year is the check
 * date's own year, so it is never a claim the data does not make.
 */
export function guideTabTitle(g: { title: string; checked: string }, locale: Locale = 'zh'): string {
  const brand = ' | NowGist';
  const year = g.checked.slice(0, 4);
  const withYear = locale === 'en' ? `${g.title} (${year})${brand}` : `${g.title}（${year}）${brand}`;
  return !/20\d\d/.test(g.title) && displayWidth(withYear) <= 62 ? withYear : `${g.title}${brand}`;
}

/** A short description is extended with the article's own summary points; nothing new is written. */
export function guideMetaDescription(g: { description: string; summary: string[] }, locale: Locale = 'zh'): string {
  const { enough, max } = META[locale];
  let out = g.description;
  for (const point of g.summary) {
    if ([...out].length >= enough) break;
    const next = locale === 'en' ? `${out.replace(/\.?$/, '.')} ${point}` : `${out.replace(/[。]?$/, '。')}${point}`;
    if ([...next].length > max) continue;
    out = next;
  }
  return out;
}
