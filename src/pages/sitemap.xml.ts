import type { APIRoute } from 'astro';
import { loadSubsidies } from '../lib/load';
import { loadPlans } from '../lib/plans';
import { loadGuides } from '../lib/guides';
import { hubPaths } from '../lib/guide-taxonomy';
import { sitemapPaths, sitemapXml } from '../lib/sitemap';

export const GET: APIRoute = ({ site }) => {
  const guides = loadGuides();
  const paths = sitemapPaths(loadSubsidies(), loadPlans().map((p) => p.id), guides.map((g) => g.slug), hubPaths(guides));
  return new Response(sitemapXml(paths, site!.href), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
