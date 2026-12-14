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
} as const;
export type Topic = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as [Topic, ...Topic[]];

export interface Destination {
  id: string;
  label: string;
  /** Raw `region` values of the data files that belong here. */
  regions: readonly string[];
}

export const DESTINATIONS: readonly Destination[] = [
  { id: 'japan', label: '日本', regions: ['日本'] },
  { id: 'korea', label: '韓國', regions: ['韓國'] },
  { id: 'thailand', label: '泰國', regions: ['泰國'] },
  { id: 'southeast-asia', label: '東南亞', regions: ['東南亞'] },
  { id: 'china-hk-macau', label: '中國・香港・澳門', regions: ['港澳中國', '港澳'] },
  { id: 'north-asia', label: '蒙古・俄羅斯', regions: ['東北亞'] },
  { id: 'india-middle-east', label: '南亞與中東', regions: ['印度中東'] },
  { id: 'europe', label: '歐洲與英國', regions: ['歐洲', '英國'] },
  { id: 'north-america', label: '美國與加拿大', regions: ['美國', '美加', '加拿大'] },
  { id: 'oceania', label: '紐西蘭與澳洲', regions: ['紐澳', '大洋洲'] },
  { id: 'africa-latin-america', label: '非洲與中南美', regions: ['非洲中南美'] },
  { id: 'taiwan', label: '台灣出入境', regions: ['台灣出入境'] },
  { id: 'general', label: '出國通用須知', regions: ['通用', '行李規定', '簽證總整理'] },
];

const FALLBACK = DESTINATIONS[DESTINATIONS.length - 1];

export const destinationOf = (region: string): Destination => DESTINATIONS.find((d) => d.regions.includes(region)) ?? FALLBACK;
export const topicOf = (g: { topic?: Topic }): Topic => g.topic ?? 'local';

export const destinationHref = (id: string) => `/zh-tw/guides/destination/${id}/`;
export const topicHref = (id: Topic) => `/zh-tw/guides/topic/${id}/`;

interface Classified { region: string; topic?: Topic }

/** Only groups that have at least one guide get a page or a link. */
export const usedDestinations = (guides: readonly Classified[]) =>
  DESTINATIONS.filter((d) => guides.some((g) => destinationOf(g.region).id === d.id));
export const usedTopics = (guides: readonly Classified[]) => TOPIC_IDS.filter((t) => guides.some((g) => topicOf(g) === t));
export const hubPaths = (guides: readonly Classified[]) => [
  ...usedDestinations(guides).map((d) => destinationHref(d.id)),
  ...usedTopics(guides).map(topicHref),
];

/** Editor's picks for the home and index pages; slugs that do not exist are skipped. */
export const FEATURED_SLUGS = [
  'japan-tax-free-refund', 'visit-japan-web', 'power-bank-on-planes', 'korea-e-arrival',
  'thailand-arrival-card', 'taiwan-passport-visa-free', 'taiwan-meat-ban', 'dcc-home-currency',
  'europe-ees-etias',
];

interface Related { slug: string; region: string; topic?: Topic; related: string[] }

/** Further reading: same destination first (same topic ahead), then same topic elsewhere. */
export function moreLike<T extends Related>(g: T, all: readonly T[], limit = 6): T[] {
  const skip = new Set([g.slug, ...g.related]);
  const dest = destinationOf(g.region).id;
  const score = (x: T) => (destinationOf(x.region).id === dest ? 2 : 0) + (topicOf(x) === topicOf(g) ? 1 : 0);
  return all
    .filter((x) => !skip.has(x.slug) && score(x) > 0)
    .sort((a, b) => score(b) - score(a) || a.slug.localeCompare(b.slug))
    .slice(0, limit);
}

export const META_MAX_CHARS = 110;

/** A short description is extended with the article's own summary points; nothing new is written. */
export function guideMetaDescription(g: { description: string; summary: string[] }): string {
  let out = g.description;
  for (const point of g.summary) {
    if ([...out].length >= 60) break;
    const next = `${out.replace(/[。]?$/, '。')}${point}`;
    if ([...next].length > META_MAX_CHARS) continue;
    out = next;
  }
  return out;
}
