import { getCollection } from 'astro:content';
import { DEFAULT_LANG, type Lang } from '../../i18n/ui';
import { indexTranslationOverrides } from './postViews';
import type {
  PostSource,
  PostSourceResult,
  RawPost,
  TranslationProvider,
  TranslationOverrides
} from './types';

async function loadLocalPosts(): Promise<RawPost[]> {
  const entries = await getCollection('posts');
  return entries
    .filter((entry) => !entry.data.draft)
    .map((entry) => ({
      translationKey: entry.data.translationKey,
      bundled: entry.data.bundled,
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

/** 同一次 getPosts 内共享内容集合，避免来源与译文覆盖重复读取本地 Markdown */
export class LocalPostStore {
  private pending?: Promise<RawPost[]>;

  getAll(): Promise<RawPost[]> {
    this.pending ??= loadLocalPosts();
    return this.pending;
  }
}

/** 本地中文 Markdown 作为源文章（后台不可达或未配置时的兜底） */
export class LocalMarkdownPostSource implements PostSource {
  constructor(
    private readonly store: LocalPostStore,
    private readonly defaultLang: Lang = DEFAULT_LANG
  ) {}

  async load(): Promise<PostSourceResult> {
    const posts = (await this.store.getAll()).filter((post) => post.lang === this.defaultLang);
    return { posts, source: 'local' };
  }
}

/** 本地非默认语言 Markdown 作为译文覆盖（始终可用，与源文章来自哪里无关） */
export class LocalMarkdownTranslationProvider implements TranslationProvider {
  constructor(
    private readonly store: LocalPostStore,
    private readonly defaultLang: Lang = DEFAULT_LANG
  ) {}

  async load(): Promise<TranslationOverrides> {
    return indexTranslationOverrides(await this.store.getAll(), this.defaultLang);
  }
}
