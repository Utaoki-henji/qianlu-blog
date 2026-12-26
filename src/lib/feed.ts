import rss from '@astrojs/rss';
import type { Lang } from '../i18n/ui';
import { ui } from '../i18n/ui';
import { localizePath } from '../i18n/utils';
import { SITE } from '../data/site';
import { getPosts } from './content';

export async function buildFeed(lang: Lang, site: URL | undefined) {
  const t = ui[lang];
  const base = site ?? new URL(SITE.url);
  const posts = (await getPosts()).filter((post) => post.lang === lang);

  return rss({
    title: lang === 'zh' ? `${SITE.brand} · 博客` : `${SITE.brand} · Blog`,
    description: t.siteDescription,
    site: base.href,
    trailingSlash: true,
    customData: `<language>${lang === 'zh' ? 'zh-CN' : 'en'}</language>`,
    items: posts.map((post) => ({
      title: post.title,
      description: post.description,
      pubDate: post.pubDate,
      link: localizePath(`/posts/${post.slug}/`, lang),
      categories: [post.category, ...post.tags]
    }))
  });
}
