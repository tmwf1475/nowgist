import type { APIRoute } from 'astro';
import { loadSubsidies } from '../lib/load';
import { loadPlans } from '../lib/plans';
import { loadGuides } from '../lib/guides';
import { sitemapPaths, sitemapXml } from '../lib/sitemap';

export const GET: APIRoute = ({ site }) =>
  new Response(sitemapXml(sitemapPaths(loadSubsidies(), loadPlans().map((p) => p.id), loadGuides().map((g) => g.slug)), site!.href), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
