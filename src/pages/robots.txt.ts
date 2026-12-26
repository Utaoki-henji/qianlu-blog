import type { APIRoute } from 'astro';
import { DEFAULT_SITE_URL } from '../lib/sitemap';

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL(DEFAULT_SITE_URL);
  const body = ['User-agent: *', 'Allow: /', '', `Sitemap: ${new URL('/sitemap-index.xml', base).href}`, ''].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
