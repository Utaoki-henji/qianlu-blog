import type { APIRoute } from 'astro';
import { DEFAULT_SITE_URL, escapeXml } from '../lib/sitemap';

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL(DEFAULT_SITE_URL);
  const loc = new URL('/sitemap-0.xml', base).href;
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <sitemap>',
    `    <loc>${escapeXml(loc)}</loc>`,
    '  </sitemap>',
    '</sitemapindex>',
    ''
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
