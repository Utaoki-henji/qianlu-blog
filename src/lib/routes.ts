import { DEFAULT_LANG, LANGS, type Lang } from '../i18n/ui';

export type StaticPageKind = 'home' | 'posts' | 'gallery' | 'tools' | 'about' | 'guestbook' | 'links';

export type ResolvedRoute =
  | { kind: StaticPageKind; lang: Lang; basePath: string }
  | { kind: 'post'; lang: Lang; basePath: string; slug: string }
  | { kind: 'tool'; lang: Lang; basePath: string; slug: string }
  | { kind: 'tag'; lang: Lang; basePath: string; tag: string }
  | { kind: 'category'; lang: Lang; basePath: string; category: string };

const STATIC_ROUTES: Record<string, { kind: StaticPageKind; basePath: string }> = {
  posts: { kind: 'posts', basePath: '/posts/' },
  gallery: { kind: 'gallery', basePath: '/gallery/' },
  tools: { kind: 'tools', basePath: '/tools/' },
  about: { kind: 'about', basePath: '/about/' },
  guestbook: { kind: 'guestbook', basePath: '/guestbook/' },
  links: { kind: 'links', basePath: '/links/' }
};

const NON_DEFAULT_LANGS = LANGS.filter((item) => item !== DEFAULT_LANG);

export function decodePathSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** 解析 SSR 动态路由参数：默认语言无前缀，其它语言带 /<lang>/ 前缀，中文标签/分类在这里解码 */
export function parseSlug(rawSlug: string | undefined): { lang: Lang; route: ResolvedRoute | null } {
  const segments = (rawSlug ?? '').split('/').map(decodePathSegment).filter(Boolean);
  let lang: Lang = DEFAULT_LANG;

  if (segments.length > 0) {
    const prefix = NON_DEFAULT_LANGS.find((item) => item === segments[0]);
    if (prefix) {
      lang = prefix;
      segments.shift();
    }
  }

  if (segments.length === 0) {
    return { lang, route: { kind: 'home', lang, basePath: '/' } };
  }

  const first = segments[0]!;
  if (segments.length === 1) {
    const entry = STATIC_ROUTES[first];
    if (entry) return { lang, route: { kind: entry.kind, lang, basePath: entry.basePath } };
    return { lang, route: null };
  }

  if (segments.length === 2) {
    const second = segments[1]!;
    if (first === 'posts') {
      return { lang, route: { kind: 'post', lang, basePath: `/posts/${second}/`, slug: second } };
    }
    if (first === 'tools') {
      return { lang, route: { kind: 'tool', lang, basePath: `/tools/${second}/`, slug: second } };
    }
    if (first === 'tags') {
      return { lang, route: { kind: 'tag', lang, basePath: `/tags/${second}/`, tag: second } };
    }
    if (first === 'categories') {
      return {
        lang,
        route: { kind: 'category', lang, basePath: `/categories/${second}/`, category: second }
      };
    }
  }

  return { lang, route: null };
}
