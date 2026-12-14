import { byCategory, byCounty } from './browse';
import { guideHref } from './guides';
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

/** Indexable built paths. Empty category/county pages are noindex and left out, same rule as their pages. */
export function sitemapPaths(all: SubsidyView[], planIds: readonly string[], guideSlugs: readonly string[] = [], guideHubs: readonly string[] = []): string[] {
  return [
    '/', '/about/', '/privacy/', '/zh-tw/', '/en/', '/zh-tw/subsidies/',
    '/zh-tw/tools/', '/en/tools/',
    '/zh-tw/tools/birth-compare/', // always built (shows a placeholder when there is no data)
    ...all.map((s) => `/zh-tw/subsidies/${s.id}/`),
    ...planIds.map((id) => `/zh-tw/plan/${id}/`),
    ...(guideSlugs.length ? ['/zh-tw/guides/', ...guideHubs, ...guideSlugs.map(guideHref)] : []),
    ...Object.keys(CATEGORY_LABELS).filter((k) => byCategory(all, k).length > 0).map((k) => `/zh-tw/category/${k}/`),
    ...COUNTIES.filter((c) => byCounty(all, c).length > 0).map((c) => `/zh-tw/county/${COUNTY_SLUGS[c]}/`),
    ...(['zh', 'en'] as const).flatMap((l) => toolsFor(l).map((x) => toolHref(x.id, l))),
  ];
}
