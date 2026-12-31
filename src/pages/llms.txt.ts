import type { APIRoute } from 'astro';
import { DEFAULT_LANG, LANG_META, LANGS, ui } from '../i18n/ui';
import { localizePath } from '../i18n/utils';
import { TOOLS } from '../data/tools';
import { SITE } from '../data/site';
import { SOCIAL_LINKS } from '../data/social';
import { getPosts } from '../lib/content';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL(SITE.url);
  const posts = await getPosts();
  const url = (path: string) => new URL(path, base).href;

  const lines: string[] = [
    `# ${SITE.brand}`,
    '',
    `> ${ui.zh.siteDescription}`,
    '',
    `> ${ui.en.siteDescription}`,
    '',
    '## 主要页面 / Key pages',
    '',
    `- [首页 / Home (中文)](${url(localizePath('/', 'zh'))}): ${ui.zh.hero.tagline1}`,
    `- [Home (English)](${url(localizePath('/', 'en'))}): ${ui.en.hero.tagline1}`,
    `- [文章 / Posts (中文)](${url(localizePath('/posts/', 'zh'))}): ${ui.zh.posts.description}`,
    `- [Posts (English)](${url(localizePath('/posts/', 'en'))}): ${ui.en.posts.description}`,
    `- [作品集 / Gallery (中文)](${url(localizePath('/gallery/', 'zh'))}): ${ui.zh.gallery.lead}`,
    `- [Gallery (English)](${url(localizePath('/gallery/', 'en'))}): ${ui.en.gallery.lead}`,
    `- [开源工具 / Open-Source Tools (中文)](${url(localizePath('/tools/', 'zh'))}): ${ui.zh.tools.lead}`,
    `- [Open-Source Tools (English)](${url(localizePath('/tools/', 'en'))}): ${ui.en.tools.lead}`,
    `- [关于 / About (中文)](${url(localizePath('/about/', 'zh'))}): ${ui.zh.about.description}`,
    `- [About (English)](${url(localizePath('/about/', 'en'))}): ${ui.en.about.description}`,
    `- [留言板 / Guestbook (中文)](${url(localizePath('/guestbook/', 'zh'))}): ${ui.zh.guestbook.description}`,
    `- [Guestbook (English)](${url(localizePath('/guestbook/', 'en'))}): ${ui.en.guestbook.description}`,
    `- [友情链接 / Friends (中文)](${url(localizePath('/links/', 'zh'))}): ${ui.zh.links.lead}`,
    `- [Friends (English)](${url(localizePath('/links/', 'en'))}): ${ui.en.links.lead}`,
    '',
    '## 开源工具 / Open-Source Tools',
    ''
  ];

  for (const tool of TOOLS) {
    for (const lang of LANGS) {
      const content = tool.content[lang];
      const suffix = lang === DEFAULT_LANG ? '' : ` · ${LANG_META[lang].shortLabel}`;
      lines.push(
        `- [${tool.name} (${tool.englishName})${suffix}](${url(localizePath(`/tools/${tool.slug}/`, lang))}): ${content.summary}`
      );
    }
  }

  lines.push('', '## 文章 / Posts', '');
  for (const post of posts) {
    lines.push(
      `- [${post.title}](${url(localizePath(`/posts/${post.slug}/`, post.lang))}): ${post.description}`
    );
  }

  lines.push(
    '',
    '## 社交账号 / Social',
    '',
    ...SOCIAL_LINKS.map(({ id, url }) => {
      const names = new Set([ui.zh.social[id], ui.en.social[id]]);
      return `- ${[...names].join(' / ')}: ${url}`;
    }),
    ''
  );

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
