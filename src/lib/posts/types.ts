import type { Lang } from '../../i18n/ui';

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

export interface FriendLink {
  id: string;
  name: string;
  url: string;
  description: string;
  avatar?: string | null;
}

export interface RawPost {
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
