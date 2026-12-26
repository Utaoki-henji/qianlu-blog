import { adminApiGet, type AdminApiRequestOptions } from '../adminApi';
import { DEFAULT_LANG } from '../../i18n/ui';
import type { PostSource, PostSourceResult, RawPost } from './types';

export type AdminApiPostSourceOptions = AdminApiRequestOptions;

/** 从管理后台公开接口获取中文源文章（后台只维护中文） */
export class AdminApiPostSource implements PostSource {
  constructor(private readonly options: AdminApiPostSourceOptions) {}

  async load(): Promise<PostSourceResult> {
    const data = await adminApiGet<{ items?: RawPost[] }>('/api/site/posts', this.options);
    const posts = (data.items ?? []).filter((item) => (item.lang ?? DEFAULT_LANG) === DEFAULT_LANG);
    return { posts, source: 'api' };
  }
}
