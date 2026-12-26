import rss from '@astrojs/rss';
import type { Lang } from '../i18n/ui';
import { HTML_LANG, ui } from '../i18n/ui';
import { localizePath } from '../i18n/utils';
import { SITE } from '../data/site';
import { getFriendLinks, getPosts, type FriendLink } from './content';

/** HTML/属性转义：友链 url、名称与描述作为 HTML 片段写入 item description */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFriendsHtml(friends: FriendLink[], emptyText: string): string {
  if (friends.length === 0) return `<p>${escapeHtml(emptyText)}</p>`;
  const items = friends
    .map((friend) => {
      const description = friend.description ? ` — ${escapeHtml(friend.description)}` : '';
      return `<li><a href="${escapeHtml(friend.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(friend.name)}</a>${description}</li>`;
    })
    .join('');
  return `<ul>${items}</ul>`;
}

export async function buildFeed(lang: Lang, site: URL | undefined) {
  const t = ui[lang];
  const base = site ?? new URL(SITE.url);
  const [allPosts, friends] = await Promise.all([getPosts(), getFriendLinks()]);
  const posts = allPosts.filter((post) => post.lang === lang);

  return rss({
    title: t.rss.feedTitle.replace('{siteName}', SITE.brand),
    description: t.siteDescription,
    site: base.href,
    trailingSlash: true,
    customData: `<language>${HTML_LANG[lang]}</language>`,
    items: [
      ...posts.map((post) => ({
        title: post.title,
        description: post.description,
        pubDate: post.pubDate,
        link: localizePath(`/posts/${post.slug}/`, lang),
        categories: [post.category, ...post.tags]
      })),
      {
        title: t.footer.links,
        link: localizePath('/links/', lang),
        description: buildFriendsHtml(friends, t.links.existingEmpty)
      }
    ]
  });
}
