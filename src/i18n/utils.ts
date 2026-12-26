import { DEFAULT_LANG, type Lang } from './ui';

/** 语言中立路径（如 `/posts/`、`/`）→ 实际 URL 路径：中文不带前缀，英文带 `/en` 前缀 */
export function localizePath(basePath: string, lang: Lang): string {
  const normalized = basePath.startsWith('/') ? basePath : `/${basePath}`;
  if (lang === DEFAULT_LANG) return normalized;
  return normalized === '/' ? `/${lang}/` : `/${lang}${normalized}`;
}

