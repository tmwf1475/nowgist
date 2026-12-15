import { byCategory, byCounty } from './browse';
import { guideHref, sitePrefix } from './guides-href';
import { loadJourneys } from './journeys';
import type { Locale } from './i18n/format';
import { CATEGORY_LABELS } from './labels';
import type { SubsidyView } from './load';
import { COUNTY_SLUGS } from './nav';
import { COUNTIES } from './schema';
import { toolHref, toolsFor } from './tools';

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sitemapXml(urls: string[], site: string): string {
  const locs = [...new Set(urls.map((u) => new URL(u, site).href))].sort();
  const body = locs.map((u) => `  <url><loc>${escapeXml(u)}</loc></url>\n`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}</urlset>\n`;
}

/** Indexable built data pages of one language. Empty category/county pages are noindex and left out, same rule as their pages. */
export function contentPaths(locale: Locale, all: SubsidyView[], planIds: readonly string[], guideSlugs: readonly string[] = [], guideHubs: readonly string[] = []): string[] {
  const base = sitePrefix(locale);
  return [
    ...(locale === 'zh' ? [] : [`${base}/`]), // the Chinese home page is the root, listed once by sitemapPaths
    `${base}/subsidies/`, `${base}/tools/`,
    `${base}/tools/birth-compare/`, // always built (shows a placeholder when there is no data)
    ...all.map((s) => `${base}/subsidies/${s.id}/`),
    ...planIds.map((id) => `${base}/plan/${id}/`),
    ...(guideSlugs.length ? loadJourneys().map((j) => `${base}/journeys/${j.id}/`) : []),
    ...(guideSlugs.length ? [`${base}/guides/`, ...guideHubs, ...guideSlugs.map((slug) => guideHref(slug, locale))] : []),
    ...Object.keys(CATEGORY_LABELS).filter((k) => byCategory(all, k).length > 0).map((k) => `${base}/category/${k}/`),
    ...COUNTIES.filter((c) => byCounty(all, c).length > 0).map((c) => `${base}/county/${COUNTY_SLUGS[c]}/`),
    ...toolsFor(locale).map((x) => toolHref(x.id, locale)),
  ];
}

/** The Chinese site's paths plus the pages every build has in both languages. */
export function sitemapPaths(all: SubsidyView[], planIds: readonly string[], guideSlugs: readonly string[] = [], guideHubs: readonly string[] = []): string[] {
  return [
    '/', '/about/', '/privacy/', '/en/', '/en/about/', '/en/privacy/', '/en/tools/',
    ...toolsFor('en').map((x) => toolHref(x.id, 'en')),
    ...contentPaths('zh', all, planIds, guideSlugs, guideHubs),
  ];
}
