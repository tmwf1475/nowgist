import type { APIRoute } from 'astro';
import { loadGuides } from '../../lib/guides';
import { loadSubsidies } from '../../lib/load';
import { buildSearchIndex } from '../../lib/search';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex(loadSubsidies(), loadGuides())), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
