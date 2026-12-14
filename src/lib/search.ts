import type { SubsidyView } from './load';
import { CATEGORY_LABELS } from './labels';
import { SEARCH_NAMES } from './seo';
import type { Category } from './schema';

export interface SearchEntry {
  id: string;
  name: string;
  agency: string;
  summary: string;
  category: Category;
  counties: string[];
  keywords: string[];
}

// everyday word -> terms that appear in the data
const SYNONYMS: Record<string, string[]> = {
  生小孩: ['生育'], 生孩子: ['生育'], 坐月子: ['生育'], 懷孕: ['生育', '孕婦'],
  房租: ['租金', '租屋'], 租房: ['租屋', '租金'], 買房: ['購屋', '住宅'],
  老人: ['長者', '老人'], 長輩: ['長者', '老人'], 阿公: ['長者'], 阿嬤: ['長者'],
  失業: ['失業', '求職'], 找工作: ['求職', '就業'],
  殘障: ['身心障礙'], 身障: ['身心障礙'],
  上學: ['就學', '學費'], 托兒: ['托育'], 帶小孩: ['托育', '育兒'],
};

export function normalize(s: string): string {
  return s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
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
  if (normalize(entry.name).includes(term)) return 10 * weight;
  if (normalize(entry.agency).includes(term) || entry.keywords.some((k) => normalize(k).includes(term))) return 4 * weight;
  if (normalize(entry.summary).includes(term)) return 2 * weight;
  return 0;
}

export function search(entries: SearchEntry[], q: string, limit = Infinity): SearchEntry[] {
  const { original, synonyms } = expandQuery(q);
  if (original === '') return [];
  const scored = entries
    .map((entry) => {
      const best = Math.max(score(entry, original, 1), ...synonyms.map((t) => score(entry, t, 0.8)));
      return { entry, best };
    })
    .filter((x) => x.best > 0);
  scored.sort((a, b) => b.best - a.best || a.entry.name.localeCompare(b.entry.name, 'zh-Hant'));
  return scored.slice(0, limit).map((x) => x.entry);
}

export function buildSearchIndex(items: SubsidyView[]): SearchEntry[] {
  return items.map((s) => ({
    id: s.id,
    name: s.name,
    agency: s.agency,
    summary: s.summary,
    category: s.category,
    counties: s.eligibility.counties ?? [],
    // The common search name (if any) is an alias, so searching it finds the subsidy.
    keywords: [CATEGORY_LABELS[s.category], ...(s.eligibility.counties ?? []), ...(SEARCH_NAMES[s.id] ? [SEARCH_NAMES[s.id]] : [])],
  }));
}
