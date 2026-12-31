import { ui, type Lang } from '../../i18n/ui.ts';
import type { RawPost, TranslationOverrides } from './types';

export type LocalizedPost = RawPost & { bodyLang?: Lang };

// 后台决定是否发布和初次发布时间。仅喵星图专题允许用随代码更新的图文替换较旧的修订。
export function selectPublishedPosts(
  local: readonly RawPost[],
  published: readonly RawPost[],
  defaultLang: Lang
): RawPost[] {
  const guide = local.find(post => post.lang === defaultLang && post.translationKey === 'meowstarmap-3-0');
  return published.map(post => {
    if (!guide || guide.translationKey !== post.translationKey) return post;
    const revision = Date.parse(guide.updatedDate ?? guide.pubDate);
    return revision > Date.parse(post.updatedDate ?? post.pubDate)
      ? { ...guide, pubDate: post.pubDate }
      : post;
  });
}

/** 本地草稿已在读取集合时排除。只补入后台没有的中文随站稿，不恢复普通下架文章。 */
export function selectBundledPosts(
  local: readonly RawPost[],
  published: readonly RawPost[],
  defaultLang: Lang
): RawPost[] {
  const keys = new Set(published.map(post => post.translationKey));
  return local.filter(post => post.bundled && post.lang === defaultLang && !keys.has(post.translationKey));
}

export function translationOverrideKey(translationKey: string, lang: Lang): string {
  return `${translationKey}:${lang}`;
}

/** 把本地 Markdown 中非默认语言的文章按 `${translationKey}:${lang}` 建索引 */
export function indexTranslationOverrides(posts: readonly RawPost[], defaultLang: Lang): Map<string, RawPost> {
  const overrides = new Map<string, RawPost>();
  for (const post of posts) {
    if (post.lang !== defaultLang) {
      overrides.set(translationOverrideKey(post.translationKey, post.lang), post);
    }
  }
  return overrides;
}

/** 生成单篇文章在目标语言下的视图：有译文覆盖则覆盖可译字段，否则回退中文源 */
export function localizePost(
  source: RawPost,
  lang: Lang,
  defaultLang: Lang,
  overrides: TranslationOverrides
): LocalizedPost {
  const base: RawPost = { ...source, lang: defaultLang };
  if (lang === defaultLang) return base;
  const override = overrides.get(translationOverrideKey(base.translationKey, lang));
  return {
    ...base,
    lang,
    title: override?.title ?? base.title,
    description: override?.description ?? base.description,
    body: override?.body ?? base.body,
    bodyLang: override?.body == null ? defaultLang : lang,
    // 专栏归属只由源分类决定，避免已翻译和缺译文章在英文站上拆成两个分类。
    category: base.category === ui[defaultLang].posts.guides
      ? ui[lang].posts.guides
      : override?.category ?? base.category,
    tags: override?.tags ?? base.tags,
    cover: override?.cover ?? base.cover
  };
}

/** 把中文源文章展开为 LANGS 下全部语言视图（纯函数，便于单测） */
export function composeLocalizedPosts(
  sources: readonly RawPost[],
  config: { langs: readonly Lang[]; defaultLang: Lang; overrides: TranslationOverrides }
): LocalizedPost[] {
  const { langs, defaultLang, overrides } = config;
  const localized: LocalizedPost[] = [];
  for (const source of sources) {
    const base: RawPost = { ...source, lang: defaultLang };
    for (const lang of langs) {
      localized.push(localizePost(base, lang, defaultLang, overrides));
    }
  }
  return localized;
}
