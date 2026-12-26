import type { APIRoute } from 'astro';
import { DEFAULT_LANG, LANG_META, LANGS, ui } from '../i18n/ui';
import { localizePath } from '../i18n/utils';
import { TOOLS } from '../data/tools';
import { SITE } from '../data/site';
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
    '本站是纤璐不会玩摄影与本兮味的紫诏两位开发者共同维护的个人主页，提供摄影作品集、计算机科普文章与开源工具介绍，支持简体中文与英文。',
    'This site is maintained by two developers, 纤璐不会玩摄影 and 本兮味的紫诏 (Utaoki-henji), featuring photography, computer-science explainers and open-source tools, available in Simplified Chinese and English.',
    '',
    '## 主要页面 / Key pages',
    '',
    `- [首页 / Home (中文)](${url(localizePath('/', 'zh'))}): ${ui.zh.hero.tagline1}`,
    `- [Home (English)](${url(localizePath('/', 'en'))}): ${ui.en.hero.tagline1}`,
    `- [作品集 / Gallery (中文)](${url(localizePath('/gallery/', 'zh'))}): ${ui.zh.gallery.lead}`,
    `- [Gallery (English)](${url(localizePath('/gallery/', 'en'))}): ${ui.en.gallery.lead}`,
    `- [开源工具 / Open-Source Tools (中文)](${url(localizePath('/tools/', 'zh'))}): ${ui.zh.tools.lead}`,
    `- [Open-Source Tools (English)](${url(localizePath('/tools/', 'en'))}): ${ui.en.tools.lead}`,
    `- [关于 / About (中文)](${url(localizePath('/about/', 'zh'))}): ${ui.zh.about.description}`,
    `- [About (English)](${url(localizePath('/about/', 'en'))}): ${ui.en.about.description}`,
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
    '- 抖音 / Douyin: https://v.douyin.com/XkTzyJeCFIU/',
    '- 哔哩哔哩 / Bilibili: https://b23.tv/vxdnlqI',
    '- 小红书 / Xiaohongshu: https://xhslink.com/m/AxkdRvT3QsH',
    '- GitHub: https://github.com/QianQianLuLu1',
    ''
  );

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
