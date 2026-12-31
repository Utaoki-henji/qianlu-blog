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
import { composeLocalizedPosts, selectBundledPosts, selectPublishedPosts, type LocalizedPost } from './posts/postViews';
import { runtimeEnv } from './runtimeEnv';
import type { Photo } from './photoTypes';
import { PHOTO_DETAILS } from '../data/photoDetails';
import { preparePhoto } from './photos';
import type {
  FriendLink,
  PostHeading,
  PostSource,
  PostSourceResult,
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

// SSR 进程内缓存，同一键在有效期内复用请求。开发默认 2 秒，生产默认 60 秒，SITE_DATA_CACHE_TTL_SECONDS=0 关闭复用。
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

function toSitePost(raw: LocalizedPost, source: SitePost['source']): SitePost {
  const { html, headings } = renderMarkdown(raw.body ?? '');
  const pubDate = new Date(raw.pubDate);
  const updated = raw.updatedDate ? new Date(raw.updatedDate) : undefined;
  return {
    slug: raw.translationKey,
    lang: raw.lang,
    bodyLang: raw.bodyLang ?? raw.lang,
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
 * 后台决定中文文章的发布状态。喵星图专题选较新修订，随站稿补入缺失条目。
 * 后台失败或未配置时使用本地中文 Markdown。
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
    const localize = ({ posts, source }: PostSourceResult) =>
      composeLocalizedPosts(posts, { langs: LANGS, defaultLang: DEFAULT_LANG, overrides })
        .map(raw => toSitePost(raw, source));
    const local = sourceResult.source === 'api' ? await localStore.getAll() : [];
    const result = sourceResult.source === 'api'
      ? localize({ source: sourceResult.source, posts: selectPublishedPosts(local, sourceResult.posts, DEFAULT_LANG) })
      : localize(sourceResult);
    const bundled = selectBundledPosts(local, sourceResult.posts, DEFAULT_LANG);
    if (bundled.length) result.push(...localize({ posts: bundled, source: 'local' }));
    return result.sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());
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
      const data = await adminApiGet<{ items?: (Photo | null)[] }>('/api/site/photos', { apiBase });
      if (!Array.isArray(data.items)) return [];
      // 只保留每个 ID 的首条有效记录，顺序与后台一致，单条坏数据不影响其他作品。
      const photos = new Map<string, Photo>();
      for (const item of data.items) {
        if (typeof item?.id !== 'string' || photos.has(item.id)) continue;
        const photo = preparePhoto(item, PHOTO_DETAILS[item.id]);
        if (photo) photos.set(photo.id, photo);
      }
      return [...photos.values()];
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
