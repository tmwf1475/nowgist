// The data as one language sees it. An item without an up-to-date translation is left out of the
// English site rather than shown half-Chinese or out of date.
import { toEnglish, type ContentKind } from './en-content';
import type { Guide } from './guide-schema';
import { loadGuides } from './guides';
import type { Locale } from './i18n/format';
import { loadSubsidies, type SubsidyView } from './load';
import type { Plan } from './plan-schema';
import { loadPlans } from './plans';

function translated<T>(kind: ContentKind, items: T[], id: (item: T) => string): T[] {
  return items.flatMap((item) => toEnglish(kind, id(item), item) ?? []);
}

export function subsidiesFor(locale: Locale): SubsidyView[] {
  const all = loadSubsidies();
  return locale === 'en' ? translated('subsidies', all, (s) => s.id) : all;
}

export function guidesFor(locale: Locale): Guide[] {
  const all = loadGuides();
  if (locale !== 'en') return all;
  const list = translated('guides', all, (g) => g.slug);
  const known = new Set(list.map((g) => g.slug));
  return list.map((g) => ({ ...g, related: g.related.filter((r) => known.has(r)) }));
}

export function plansFor(locale: Locale): Plan[] {
  const all = loadPlans();
  return locale === 'en' ? translated('plans', all, (p) => p.id) : all;
}

/** True when the same item also has a page in the other language (drives hreflang and the switcher). */
export function hasEnglish<T>(kind: ContentKind, id: string, source: T): boolean {
  return toEnglish(kind, id, source) !== null;
}
