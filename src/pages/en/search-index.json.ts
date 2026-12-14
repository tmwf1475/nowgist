import type { APIRoute } from 'astro';
import { searchIndexResponse } from '../../lib/routes';

export const GET: APIRoute = () => searchIndexResponse('en');
