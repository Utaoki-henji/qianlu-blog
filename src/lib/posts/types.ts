import type { Lang } from '../../i18n/ui';

export interface PostHeading {
  depth: number;
  slug: string;
  text: string;
}

export interface SitePost {
  slug: string;
  lang: Lang;
  /** 缺少译文时，正文沿用源语言，界面和链接仍按 lang 生成。 */
  bodyLang: Lang;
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

export interface FriendLink {
  id: string;
  name: string;
  url: string;
  description: string;
  avatar?: string | null;
}

export interface RawPost {
  translationKey: string;
  /** 仅本地中文源使用。后台未提供同一键时，仍随站点发布。 */
  bundled?: boolean;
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

export type PostSourceKind = 'api' | 'local';

export interface PostSourceResult {
  posts: RawPost[];
  source: PostSourceKind;
}

/** 中文源文章来源策略（后台 API / 本地 Markdown / 失败回退） */
export interface PostSource {
  load(): Promise<PostSourceResult>;
}

/** 某语言的本地译文覆盖：key 为 `${translationKey}:${lang}` */
export type TranslationOverrides = ReadonlyMap<string, RawPost>;

export interface TranslationProvider {
  load(): Promise<TranslationOverrides>;
}
