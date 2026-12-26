import { getCollection } from 'astro:content';
import { Marked, type Tokens } from 'marked';
import type { Lang } from '../i18n/ui';
import { SITE } from '../data/site';

/** 构建期拉取后台数据的基地址（不设则全部回退到仓库内本地内容） */
const ADMIN_API_BASE = (import.meta.env.ADMIN_API_BASE ?? process.env.ADMIN_API_BASE ?? '').replace(/\/+$/, '');
const IS_PROD = import.meta.env.PROD;

export interface PostHeading {
  depth: number;
  slug: string;
  text: string;
}

export interface SitePost {
  slug: string;
  lang: Lang;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  category: string;
  tags: string[];
  cover?: string;
  body: string;
  html: string;
  headings: PostHeading[];
  source: 'api' | 'local';
}

export interface SiteSettings {
  heroImage: string;
  heroImageAlt: string;
  heroTaglineZh: string;
  heroTaglineEn: string;
}

export interface FriendLink {
  id: string;
  name: string;
  url: string;
  description: string;
  avatar?: string | null;
}

const DEFAULT_SETTINGS: SiteSettings = {
  heroImage: '/photos/photo-20-4k.webp',
  heroImageAlt: '陆家嘴夜色与月亮',
  heroTaglineZh: '',
  heroTaglineEn: ''
};

interface RawPost {
  translationKey: string;
  lang: Lang;
  title: string;
  description: string;
  body: string;
  category: string;
  tags: string[];
  cover?: string | null;
  pubDate: string;
  updatedDate?: string | null;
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

async function fetchApi<T>(path: string): Promise<T> {
  const res = await fetch(`${ADMIN_API_BASE}${path}`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`admin api ${path} -> HTTP ${res.status}`);
  return (await res.json()) as T;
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

async function loadLocalPosts(): Promise<RawPost[]> {
  const entries = await getCollection('posts');
  return entries
    .filter((entry) => !entry.data.draft)
    .map((entry) => ({
      translationKey: entry.data.translationKey,
      lang: entry.data.lang,
      title: entry.data.title,
      description: entry.data.description,
      body: entry.body ?? '',
      category: entry.data.category,
      tags: entry.data.tags,
      cover: entry.data.cover ?? null,
      pubDate: entry.data.pubDate.toISOString(),
      updatedDate: (entry.data.updatedDate ?? entry.data.pubDate).toISOString()
    }));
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

/** 全部文章（中英文），按发布日期倒序。配置 ADMIN_API_BASE 时取自管理后台，否则用仓库内 Markdown 兜底 */
export async function getPosts(): Promise<SitePost[]> {
  const posts = await cached('posts', async () => {
    let raws: RawPost[];
    let source: SitePost['source'];
    if (ADMIN_API_BASE) {
      try {
        const data = await fetchApi<{ items: RawPost[] }>('/api/site/posts');
        raws = data.items;
        source = 'api';
      } catch (err) {
        console.warn(`[content] 拉取后台文章失败，回退本地内容：${(err as Error).message}`);
        raws = await loadLocalPosts();
        source = 'local';
      }
    } else {
      raws = await loadLocalPosts();
      source = 'local';
    }
    return raws.map((raw) => toSitePost(raw, source)).sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());
  });
  return posts;
}

/** 站点设置（首页封面图、标语等）；后台不可达时回退默认值 */
export async function getSettings(): Promise<SiteSettings> {
  if (!ADMIN_API_BASE) return { ...DEFAULT_SETTINGS };
  try {
    return await cached('settings', async () => {
      const data = await fetchApi<Partial<SiteSettings>>('/api/site/settings');
      return {
        heroImage: data.heroImage?.trim() || DEFAULT_SETTINGS.heroImage,
        heroImageAlt: data.heroImageAlt?.trim() ?? DEFAULT_SETTINGS.heroImageAlt,
        heroTaglineZh: data.heroTaglineZh?.trim() ?? '',
        heroTaglineEn: data.heroTaglineEn?.trim() ?? ''
      };
    });
  } catch (err) {
    console.warn(`[content] 拉取站点设置失败，使用默认值：${(err as Error).message}`);
    return { ...DEFAULT_SETTINGS };
  }
}

/** 友情链接（仅启用的，后台已按排序值升序）；后台不可达时为空 */
export async function getFriendLinks(): Promise<FriendLink[]> {
  if (!ADMIN_API_BASE) return [];
  try {
    return await cached('friends', async () => {
      const data = await fetchApi<{ items: FriendLink[] }>('/api/site/friends');
      return data.items;
    });
  } catch (err) {
    console.warn(`[content] 拉取友链失败：${(err as Error).message}`);
    return [];
  }
}

export const SITE_DEFAULT_HERO_IMAGE_ALT = SITE.brand;
