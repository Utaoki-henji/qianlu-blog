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

/** 构建期拉取后台数据的基地址（不设则全部回退到仓库内本地内容） */
const ADMIN_API_BASE = (import.meta.env.ADMIN_API_BASE ?? process.env.ADMIN_API_BASE ?? '').replace(/\/+$/, '');
const IS_PROD = import.meta.env.PROD;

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

// 构建期一次性拉取；开发模式短缓存，方便后台改完后刷新即可看到
const cache = new Map<string, { at: number; value: Promise<unknown> }>();
const DEV_TTL_MS = 1500;

function cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && (IS_PROD || Date.now() - hit.at < DEV_TTL_MS)) return hit.value as Promise<T>;
  const value = loader().catch((err) => {
    cache.delete(key);
    throw err;
  });
  cache.set(key, { at: Date.now(), value });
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
    const localStore = new LocalPostStore();
    const localSource = new LocalMarkdownPostSource(localStore);
    const source: PostSource = ADMIN_API_BASE
      ? new FallbackPostSource(new AdminApiPostSource({ apiBase: ADMIN_API_BASE }), localSource, (err) => {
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
    if (!ADMIN_API_BASE) {
      console.warn('[content] 未配置 ADMIN_API_BASE，作品集照片为空');
      return [];
    }
    try {
      const data = await adminApiGet<{ items?: Photo[] }>('/api/site/photos', {
        apiBase: ADMIN_API_BASE
      });
      return Array.isArray(data.items) ? data.items : [];
    } catch (err) {
      console.warn(`[content] 拉取作品集照片失败，回退为空：${(err as Error).message}`);
      return [];
    }
  });
}

/** 友情链接（仅启用的，后台已按排序值升序）；后台不可达时为空 */
export async function getFriendLinks(): Promise<FriendLink[]> {
  if (!ADMIN_API_BASE) return [];
  try {
    return await cached('friends', async () => {
      const data = await adminApiGet<{ items: FriendLink[] }>('/api/site/friends', {
        apiBase: ADMIN_API_BASE
      });
      return data.items;
    });
  } catch (err) {
    console.warn(`[content] 拉取友链失败：${(err as Error).message}`);
    return [];
  }
}
