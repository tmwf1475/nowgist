import type { Guide } from './guide-schema';
import { destinationLabel, destinationOf, lifeGroupOf, localDestination, topicLabel, topicOf } from './guide-taxonomy';
import { guideHref, sitePrefix } from './guides-href';
import type { Locale } from './i18n/format';
import type { SubsidyView } from './load';
import { countyName, labels } from './labels';
import { SEARCH_NAMES } from './seo';
import type { Category } from './schema';

export interface SearchEntry {
  type: 'subsidy' | 'guide' | 'tool';
  url: string;
  id: string;
  name: string;
  agency: string;
  summary: string;
  category: Category | 'travel' | 'life' | 'tool';
  counties: string[];
  keywords: string[];
  /** Shown under a guide result; not searched, so a topic name does not match every article in it. */
  label?: string;
}

// everyday word -> terms that appear in the data
const SYNONYMS: Record<string, string[]> = {
  生小孩: ['生育'], 生孩子: ['生育'], 坐月子: ['生育'], 懷孕: ['生育', '孕婦'],
  房租: ['租金', '租屋'], 租房: ['租屋', '租金'], 買房: ['購屋', '住宅'],
  老人: ['長者', '老人'], 長輩: ['長者', '老人'], 阿公: ['長者'], 阿嬤: ['長者'],
  失業: ['失業', '求職'], 找工作: ['求職', '就業'],
  殘障: ['身心障礙'], 身障: ['身心障礙'],
  上學: ['就學', '學費'], 托兒: ['托育'], 帶小孩: ['托育', '育兒'],
  // travel
  網卡: ['sim', '漫遊'], 手機上網: ['sim', '漫遊'], 換錢: ['現金', '提款'], 領錢: ['提款', 'atm'],
  簽証: ['簽證'], 入境卡: ['入境'], 海關: ['海關', '申報'], 租車: ['租車', '自駕'],
  開車: ['自駕', '駕照'], 退費: ['退款', '退票', '退稅'], 電子煙: ['電子菸'], 行充: ['行動電源'],
  保險: ['保險'], 住宿: ['住宿', '訂房', '旅館'], 飯店: ['訂房', '旅宿'], 機票: ['機票', '班機'],
  掉護照: ['遺失'], 護照不見: ['遺失'],
};

export function normalize(s: string): string {
  return s.normalize('NFKC').toLowerCase().replace(/臺/g, '台').replace(/\s+/g, '');
}

export function expandQuery(q: string): { original: string; synonyms: string[] } {
  const original = normalize(q);
  const synonyms: string[] = [];
  for (const [word, terms] of Object.entries(SYNONYMS)) {
    if (original.includes(normalize(word))) {
      for (const t of terms) if (!synonyms.includes(normalize(t))) synonyms.push(normalize(t));
    }
  }
  return { original, synonyms };
}

function score(entry: SearchEntry, term: string, weight: number): number {
  if (term === '') return 0;
  if (entry.type === 'tool' && (normalize(entry.name) === term || entry.keywords.some(k => normalize(k) === term))) return 15 * weight;
  if (normalize(entry.name).includes(term)) return 10 * weight;
  if (normalize(entry.agency).includes(term) || entry.keywords.some((k) => normalize(k).includes(term))) return 4 * weight;
  if (normalize(entry.summary).includes(term)) return 2 * weight;
  return 0;
}

// Words people type straight after a place name without a space: 日本退稅, 泰國電子菸.
const PLACES = ['日本', '韓國', '泰國', '越南', '菲律賓', '馬來西亞', '新加坡', '印尼', '峇里島', '香港', '澳門', '中國', '美國', '加拿大', '英國', '歐洲', '法國', '紐西蘭', '澳洲', '台灣', '印度', '土耳其'];

/** Space-separated words must all match. A query starting with a place name is also split there. */
export function queryTerms(q: string): string[] {
  const words = q.split(/[\s,，、]+/).map(normalize).filter(Boolean);
  return words.flatMap((w) => {
    const place = PLACES.find((p) => w.startsWith(p) && w.length > p.length);
    return place ? [place, w.slice(place.length)] : [w];
  });
}

function termScore(entry: SearchEntry, term: string): number {
  const { original, synonyms } = expandQuery(term);
  return Math.max(score(entry, original, 1), ...synonyms.map((t) => score(entry, t, 0.8)));
}

export function search(entries: SearchEntry[], q: string, limit = Infinity): SearchEntry[] {
  const terms = queryTerms(q);
  if (terms.length === 0) return [];
  const scored = entries
    .map((entry) => {
      const each = terms.map((t) => termScore(entry, t));
      return { entry, best: each.every((n) => n > 0) ? each.reduce((a, b) => a + b, 0) : 0 };
    })
    .filter((x) => x.best > 0);
  scored.sort((a, b) => b.best - a.best || a.entry.name.localeCompare(b.entry.name, 'zh-Hant'));
  return scored.slice(0, limit).map((x) => x.entry);
}

export function buildSearchIndex(items: SubsidyView[], guides: readonly Guide[] = [], locale: Locale = 'zh'): SearchEntry[] {
  const subsidies: SearchEntry[] = items.map((s) => {
    const counties = (s.eligibility.counties ?? []).map((c) => countyName(c, locale));
    return {
      type: 'subsidy',
      url: `${sitePrefix(locale)}/subsidies/${s.id}/`,
      id: s.id,
      name: s.name,
      agency: s.agency,
      summary: s.summary,
      category: s.category,
      counties,
      // The common search name (Chinese only) is an alias, so searching it finds the subsidy.
      keywords: [labels(locale).category[s.category], ...counties, ...(locale === 'zh' && SEARCH_NAMES[s.id] ? [SEARCH_NAMES[s.id]] : [])],
    };
  });
  const travel: SearchEntry[] = guides.map((g) => {
    const group = lifeGroupOf(g);
    if (group) {
      const groupName = locale === 'en' ? group.en : group.label;
      const topicName = topicLabel(topicOf(g), locale);
      return {
        type: 'guide',
        url: guideHref(g.slug, locale),
        id: g.slug,
        name: g.title,
        agency: '',
        summary: `${g.description} ${g.summary.join(' ')}`,
        category: 'life',
        counties: [],
        keywords: locale === 'en' ? ['life', groupName, topicName] : ['生活', groupName, topicName],
        label: groupName === topicName ? groupName : `${groupName}${locale === 'en' ? ' · ' : '・'}${topicName}`,
      };
    }
    const dest = destinationLabel(destinationOf(g.region), locale);
    const domestic = localDestination(destinationOf(g.region).id);
    return {
      type: 'guide',
      url: guideHref(g.slug, locale),
      id: g.slug,
      name: g.title,
      agency: '',
      summary: `${g.description} ${g.summary.join(' ')}`,
      category: 'travel',
      counties: [],
      keywords: locale === 'en' ? [dest, 'travel', domestic ? 'Taiwan' : 'abroad'] : [g.region, dest, '旅遊', domestic ? '國內' : '出國'],
      label: `${dest}${locale === 'en' ? ' · ' : '・'}${topicLabel(topicOf(g), locale)}`,
    };
  });
  return [...subsidies, ...travel];
}
