import type { APIRoute } from 'astro';
import { loadSubsidies } from '../../lib/load';
import { buildSearchIndex } from '../../lib/search';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex(loadSubsidies())), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
