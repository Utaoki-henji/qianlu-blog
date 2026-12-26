import rss from '@astrojs/rss';
import type { Lang } from '../i18n/ui';
import { HTML_LANG, ui } from '../i18n/ui';
import { localizePath } from '../i18n/utils';
import { SITE } from '../data/site';
import { getPosts } from './content';

export async function buildFeed(lang: Lang, site: URL | undefined) {
  const t = ui[lang];
  const base = site ?? new URL(SITE.url);
  const posts = (await getPosts()).filter((post) => post.lang === lang);

  return rss({
    title: t.rss.feedTitle.replace('{siteName}', SITE.brand),
    description: t.siteDescription,
    site: base.href,
    trailingSlash: true,
    customData: `<language>${HTML_LANG[lang]}</language>`,
    items: posts.map((post) => ({
      title: post.title,
      description: post.description,
      pubDate: post.pubDate,
      link: localizePath(`/posts/${post.slug}/`, lang),
      categories: [post.category, ...post.tags]
    }))
  });
}
