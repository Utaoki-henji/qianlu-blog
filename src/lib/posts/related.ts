import { DEFAULT_LANG } from '../../i18n/ui.ts';
import type { SitePost } from './types';

/** 用中文源数据比较主题，链接和标题取读者正在浏览的语言。 */
export function relatedPosts(current: SitePost, posts: readonly SitePost[]): SitePost[] {
  const sources = new Map(posts.filter(p => p.lang === DEFAULT_LANG).map(p => [p.slug, p]));
  const topic = sources.get(current.slug) ?? current;
  const tags = new Set(topic.tags);
  const seen = new Set([current.slug]);
  const matches = [];
  for (const post of posts) {
    if (post.lang !== current.lang || seen.has(post.slug)) continue;
    seen.add(post.slug);
    const source = sources.get(post.slug) ?? post;
    const sameCategory = Boolean(topic.category) && source.category === topic.category;
    const shared = [...new Set(source.tags)].filter(tag => tags.has(tag)).length;
    if (sameCategory || shared) matches.push({ post, sameCategory, shared });
  }

  return matches.sort((a, b) =>
    Number(b.sameCategory) - Number(a.sameCategory) ||
    b.shared - a.shared ||
    b.post.pubDate.valueOf() - a.post.pubDate.valueOf()
  ).slice(0, 3).map(match => match.post);
}
