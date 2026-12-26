import { LANGS } from '../i18n/ui';
import { localizePath } from '../i18n/utils';
import { SITE } from '../data/site';
import { TOOLS } from '../data/tools';
import { getPosts } from './content';

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

const STATIC_PATHS = ['/', '/posts/', '/gallery/', '/tools/', '/about/', '/guestbook/', '/links/'];

function latestIso(dates: Date[]): string | undefined {
  if (dates.length === 0) return undefined;
  return new Date(Math.max(...dates.map((date) => date.getTime()))).toISOString();
}

export async function getSitemapEntries(base: URL): Promise<SitemapEntry[]> {
  const posts = await getPosts();
  const entries = new Map<string, string | undefined>();

  const add = (path: string, lastmod?: string) => {
    const loc = new URL(path, base).href;
    const existing = entries.get(loc);
    if (!entries.has(loc) || (lastmod && (!existing || lastmod > existing))) {
      entries.set(loc, lastmod);
    }
  };

  for (const lang of LANGS) {
    for (const path of STATIC_PATHS) add(localizePath(path, lang));

    for (const tool of TOOLS) {
      add(localizePath(`/tools/${tool.slug}/`, lang), tool.updatedAt);
    }

    const langPosts = posts.filter((post) => post.lang === lang);
    for (const post of langPosts) {
      add(localizePath(`/posts/${post.slug}/`, lang), (post.updatedDate ?? post.pubDate).toISOString());
    }

    const tagDates = new Map<string, Date[]>();
    const categoryDates = new Map<string, Date[]>();
    for (const post of langPosts) {
      const date = post.updatedDate ?? post.pubDate;
      for (const tag of post.tags) tagDates.set(tag, [...(tagDates.get(tag) ?? []), date]);
      categoryDates.set(post.category, [...(categoryDates.get(post.category) ?? []), date]);
    }
    for (const [tag, dates] of tagDates) add(localizePath(`/tags/${tag}/`, lang), latestIso(dates));
    for (const [category, dates] of categoryDates) {
      add(localizePath(`/categories/${category}/`, lang), latestIso(dates));
    }
  }

  return [...entries.entries()].map(([loc, lastmod]) => ({ loc, lastmod }));
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const DEFAULT_SITE_URL = SITE.url;
