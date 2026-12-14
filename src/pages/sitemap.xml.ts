import type { APIRoute } from 'astro';
import { guidesFor, plansFor, subsidiesFor } from '../lib/localized';
import { hubPaths } from '../lib/guide-taxonomy';
import { contentPaths, sitemapPaths, sitemapXml } from '../lib/sitemap';
import type { Locale } from '../lib/i18n/format';

const args = (locale: Locale) => {
  const guides = guidesFor(locale);
  return [subsidiesFor(locale), plansFor(locale).map((p) => p.id), guides.map((g) => g.slug), hubPaths(guides, locale)] as const;
};

export const GET: APIRoute = ({ site }) =>
  new Response(sitemapXml([...sitemapPaths(...args('zh')), ...contentPaths('en', ...args('en'))], site!.href), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
