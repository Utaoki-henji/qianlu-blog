import { Marked, type Tokens } from 'marked';
import { DEFAULT_LANG, LANGS } from '../i18n/ui';
import { adminApiGet } from './adminApi';
import { AdminApiPostSource } from './posts/adminApiSource';
import { FallbackPostSource } from './posts/fallbackPostSource';
import {
  LocalMarkdownPostSource,
  LocalMarkdownTranslationProvider,
  LocalPostStore
} from './posts/localPostSource';
import { composeLocalizedPosts } from './posts/postViews';
import { runtimeEnv } from './runtimeEnv';
import type { Photo } from './photoTypes';
import type {
  FriendLink,
  PostHeading,
  PostSource,
  RawPost,
  SitePost
} from './posts/types';

export type { FriendLink, PostHeading, RawPost, SitePost } from './posts/types';
export type { Photo, PhotoSizes, PhotoSource, PhotoVariant } from './photoTypes';

export interface SiteStats {
  totalViews: number;
  todayViews: number;
  asOf?: string;
}

/** 后台数据接口基地址：运行时优先读取 process.env.ADMIN_API_BASE，兼容 import.meta.env */
function adminApiBase(): string {
  return (runtimeEnv('ADMIN_API_BASE') ?? '').replace(/\/+$/, '');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function renderMarkdown(markdown: string): { html: string; headings: PostHeading[] } {
  const headings: PostHeading[] = [];
  const slugCounts = new Map<string, number>();
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading(token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        const text = stripTags(inner);
        const base = slugify(text) || `section-${headings.length + 1}`;
        const seen = slugCounts.get(base) ?? 0;
        slugCounts.set(base, seen + 1);
        const slug = seen === 0 ? base : `${base}-${seen}`;
        if (token.depth === 2 || token.depth === 3) headings.push({ depth: token.depth, slug, text });
        return `<h${token.depth} id="${slug}">${inner}</h${token.depth}>\n`;
      }
    }
  });
  const html = marked.parse(markdown, { async: false }) as string;
  return { html, headings };
}

// SSR 运行时内存缓存：同 key 并发请求合并，TTL 默认 60s，可用 SITE_DATA_CACHE_TTL_SECONDS 覆盖
interface CacheEntry {
  expiresAt: number;
  value: Promise<unknown>;
}

const cache = new Map<string, CacheEntry>();
const DEFAULT_CACHE_TTL_MS = import.meta.env.DEV ? 2000 : 60_000;

function dataCacheTtlMs(): number {
  const raw = runtimeEnv('SITE_DATA_CACHE_TTL_SECONDS');
  if (raw !== undefined && raw.trim() !== '') {
    const seconds = Number(raw);
    if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  }
  return DEFAULT_CACHE_TTL_MS;
}

function cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) return hit.value as Promise<T>;

  const entry: CacheEntry = {
    expiresAt: now + dataCacheTtlMs(),
    value: Promise.resolve()
  };
  const value = loader().catch((err) => {
    if (cache.get(key) === entry) cache.delete(key);
    throw err;
  });
  entry.value = value;
  cache.set(key, entry);
  return value;
}

function toSitePost(raw: RawPost, source: SitePost['source']): SitePost {
  const { html, headings } = renderMarkdown(raw.body ?? '');
  const pubDate = new Date(raw.pubDate);
  const updated = raw.updatedDate ? new Date(raw.updatedDate) : undefined;
  return {
    slug: raw.translationKey,
    lang: raw.lang,
    title: raw.title,
    description: raw.description,
    pubDate,
    updatedDate: updated && updated.getTime() !== pubDate.getTime() ? updated : undefined,
    category: raw.category,
    tags: raw.tags ?? [],
    cover: raw.cover ?? undefined,
    body: raw.body ?? '',
    html,
    headings,
    source
  };
}

/**
 * 全部语言的站点文章视图，按发布日期倒序。
 * 中文是唯一源文章：配置 ADMIN_API_BASE 时取后台（失败回退本地中文 Markdown），否则用本地中文 Markdown；
 * 非中文语言使用本地同 translationKey 的译文 Markdown 覆盖，缺失时回退中文源字段。
 */
export async function getPosts(): Promise<SitePost[]> {
  const posts = await cached('posts', async () => {
    const apiBase = adminApiBase();
    const localStore = new LocalPostStore();
    const localSource = new LocalMarkdownPostSource(localStore);
    const source: PostSource = apiBase
      ? new FallbackPostSource(new AdminApiPostSource({ apiBase }), localSource, (err) => {
          console.warn(`[content] 拉取后台文章失败，回退本地内容：${(err as Error).message}`);
        })
      : localSource;
    const translationProvider = new LocalMarkdownTranslationProvider(localStore);

    const [sourceResult, overrides] = await Promise.all([source.load(), translationProvider.load()]);
    const localized = composeLocalizedPosts(sourceResult.posts, {
      langs: LANGS,
      defaultLang: DEFAULT_LANG,
      overrides
    });
    return localized
      .map((raw) => toSitePost(raw, sourceResult.source))
      .sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());
  });
  return posts;
}

/** 作品集照片（仅启用的，后台已按 sortOrder 升序）；未配置后台、请求失败或非 2xx 时为空 */
export async function getPhotos(): Promise<Photo[]> {
  return cached('photos', async () => {
    const apiBase = adminApiBase();
    if (!apiBase) {
      console.warn('[content] 未配置 ADMIN_API_BASE，作品集照片为空');
      return [];
    }
    try {
      const data = await adminApiGet<{ items?: Photo[] }>('/api/site/photos', { apiBase });
      return Array.isArray(data.items) ? data.items : [];
    } catch (err) {
      console.warn(`[content] 拉取作品集照片失败，回退为空：${(err as Error).message}`);
      return [];
    }
  });
}

/** 友情链接（仅启用的，后台已按排序值升序）；后台不可达时为空 */
export async function getFriendLinks(): Promise<FriendLink[]> {
  return cached('friends', async () => {
    const apiBase = adminApiBase();
    if (!apiBase) return [];
    try {
      const data = await adminApiGet<{ items?: FriendLink[] }>('/api/site/friends', { apiBase });
      return Array.isArray(data.items) ? data.items : [];
    } catch (err) {
      console.warn(`[content] 拉取友链失败：${(err as Error).message}`);
      return [];
    }
  });
}

/** 站点访问统计汇总（公开接口 /api/site/stats）；未配置后台、请求失败或字段非法时为 null */
export async function getSiteStats(): Promise<SiteStats | null> {
  return cached('site-stats', async () => {
    const apiBase = adminApiBase();
    if (!apiBase) {
      console.warn('[content] 未配置 ADMIN_API_BASE，站点统计不可用');
      return null;
    }
    try {
      const data = await adminApiGet<Partial<SiteStats>>('/api/site/stats', { apiBase });
      if (typeof data?.totalViews !== 'number' || typeof data?.todayViews !== 'number') {
        console.warn('[content] 站点统计响应字段无效，已忽略');
        return null;
      }
      if (!Number.isFinite(data.totalViews) || !Number.isFinite(data.todayViews)) {
        console.warn('[content] 站点统计响应字段非有限数字，已忽略');
        return null;
      }
      return {
        totalViews: Math.max(0, Math.trunc(data.totalViews)),
        todayViews: Math.max(0, Math.trunc(data.todayViews)),
        ...(typeof data.asOf === 'string' && data.asOf ? { asOf: data.asOf } : {})
      };
    } catch (err) {
      console.warn(`[content] 拉取站点统计失败：${(err as Error).message}`);
      return null;
    }
  });
}
