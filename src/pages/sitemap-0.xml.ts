import type { APIRoute } from 'astro';
import { DEFAULT_SITE_URL, escapeXml, getSitemapEntries } from '../lib/sitemap';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL(DEFAULT_SITE_URL);
  const entries = await getSitemapEntries(base);
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
  for (const entry of entries) {
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
    if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    lines.push('  </url>');
  }
  lines.push('</urlset>', '');
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' }
  });
};
