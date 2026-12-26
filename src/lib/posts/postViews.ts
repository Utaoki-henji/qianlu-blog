import type { Lang } from '../../i18n/ui';
import type { RawPost, TranslationOverrides } from './types';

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
): RawPost {
  const base: RawPost = { ...source, lang: defaultLang };
  if (lang === defaultLang) return base;
  const override = overrides.get(translationOverrideKey(base.translationKey, lang));
  return {
    ...base,
    lang,
    title: override?.title ?? base.title,
    description: override?.description ?? base.description,
    body: override?.body ?? base.body,
    category: override?.category ?? base.category,
    tags: override?.tags ?? base.tags,
    cover: override?.cover ?? base.cover
  };
}

/** 把中文源文章展开为 LANGS 下全部语言视图（纯函数，便于单测） */
export function composeLocalizedPosts(
  sources: readonly RawPost[],
  config: { langs: readonly Lang[]; defaultLang: Lang; overrides: TranslationOverrides }
): RawPost[] {
  const { langs, defaultLang, overrides } = config;
  const localized: RawPost[] = [];
  for (const source of sources) {
    const base: RawPost = { ...source, lang: defaultLang };
    for (const lang of langs) {
      localized.push(localizePost(base, lang, defaultLang, overrides));
    }
  }
  return localized;
}
