# 纤璐不会玩摄影 · 个人主页

基于 Astro 的静态个人主页与博客，保留 Hexo 博客式的内容组织（文章列表、分类、标签、目录、侧栏），同时针对 SEO 与 GEO（生成式引擎优化）设计。支持简体中文与英文，中文为默认语言（根路径），英文挂在 `/en/` 下。

## 技术栈

- Astro 7（静态输出、Content Collections、`.astro` 页面）
- React 19（仅作品集灯箱 `GalleryGrid.tsx` 为岛屿，`client:load`）
- Tailwind CSS 4（`@tailwindcss/vite`，语义令牌 + 日间/夜间主题）
- `@astrojs/sitemap`、`@astrojs/rss`、`marked`
- 喵星图管理后台（`MeowStarMap-Admin`）提供文章、站点配置、友链、留言与访问统计接口

## 管理后台接入

环境变量（见 `.env.example`，本地默认指向 `http://127.0.0.1:8787`）：

| 变量 | 作用 |
| --- | --- |
| `ADMIN_API_BASE` | 构建期拉取文章、站点设置、友链；不设则只用仓库内本地 Markdown |
| `PUBLIC_ADMIN_API_BASE` | 浏览器端调用留言与访问统计公开接口 |

- **构建时静态**：`src/lib/content.ts` 从 `/api/site/posts`、`/api/site/settings`、`/api/site/friends` 拉取并写入静态 HTML（Markdown 由 `marked` 渲染，自动生成目录锚点）；后台不可达时文章回退到 `src/content/posts/` 本地 Markdown，设置与友链回退默认值。后台发布内容后需重新 `npm run build` 才生效。
- **运行时动态**：页面加载时 `POST /api/site/views` 记一次访问（同会话同路径去重），并把该路径累计阅读量回填到文章头部的 `data-page-views`；文章底部与 `/guestbook/` 留言板通过 `/api/site/comments` 读取已审留言、`POST` 提交留言（蜜罐 + 待审核）。留言审核在管理后台「个人主页 → 留言管理」完成。
- 首页全屏 Hero：100svh 粉紫暮色天空（CSS/SVG 星月、云层、法阵环，不依赖图片），居中站名/标语 + 底部下滑提示；`/api/site/settings` 的 `heroTaglineZh` / `heroTaglineEn` 覆盖首页标语，友链展示在侧栏。
- 后台初始为空时站点仍可用：文章回退本地 Markdown、留言显示空状态，接口失败不阻塞页面。

## 常用命令

```bash
npm install
npm run dev      # 本地开发 http://localhost:4321
npm run build    # 构建静态站点到 dist/
npm run preview  # 预览构建产物
npm run check    # astro check（类型检查）
```

## 上线前必改

1. `astro.config.mjs` 的 `site` 与 `src/data/site.ts` 的 `SITE.url` 改成实际域名（canonical、hreflang、sitemap、RSS、JSON-LD、robots 都从这里取）。
2. 若更换部署路径/域名后，把站点提交到百度搜索资源平台 / IndexNow / Google Search Console，并提交 `/sitemap-index.xml`。

## 目录结构

```text
public/
├── photos/          # 摄影作品（2k/4k，avif + webp，由旧站资源迁移）
├── projects/        # 开源工具封面
└── favicon.svg
src/
├── content/posts/   # 博客文章（Markdown，中英文各一份）
├── content.config.ts
├── data/
│   ├── photos.json  # 作品清单（尺寸、多格式路径）
│   ├── tools.ts     # 开源工具数据（中英文内容）
│   ├── journey.ts   # 摄影之路四阶段
│   ├── social.ts    # 社交平台链接
│   └── site.ts      # 站点名、作者、占位域名
├── i18n/
│   ├── ui.ts        # 中英文界面文案字典
│   └── utils.ts     # 语言路径映射 localizePath
├── layouts/BaseLayout.astro   # head meta / hreflang / OG / JSON-LD / 主题脚本 / 访问统计
├── components/      # Header、Footer、Sidebar、PostCard、ToolCard、Breadcrumbs、Comments、GalleryGrid
├── lib/             # 日期格式、阅读时长、RSS；content.ts 后台内容层、api.ts 公开接口地址
├── pages/
│   ├── [...slug].astro     # 全部内容路由（中英文由 getStaticPaths 生成）
│   ├── 404.astro
│   ├── robots.txt.ts
│   ├── llms.txt.ts
│   ├── rss.xml.ts / en/rss.xml.ts
└── styles/global.css
```

## 写文章

配置了 `ADMIN_API_BASE` 时，文章以管理后台「个人主页 → 主页文章」为准（正文写 Markdown，slug 即 `translationKey`）；未配置或后台不可达时回退到 `src/content/posts/` 本地 Markdown。

在 `src/content/posts/` 下新建 Markdown，中英文各一份，用相同的 `translationKey` 配对：

```yaml
---
title: '标题'
description: '摘要，会写进 description 与卡片'
pubDate: 2026-12-16
lang: zh              # zh | en
translationKey: 'my-post'   # 决定 URL：/posts/my-post/ 与 /en/posts/my-post/
category: '开源工具'
tags: ['标签一', '标签二']
cover: '/projects/nikki-cover.webp'   # 可选
draft: false          # 可选，true 不生成页面
---
```

- 文章 URL 取 `translationKey`，与文件名无关。
- 分类页、标签页自动生成（中文 `/categories/xxx/`、`/tags/xxx/`，英文在 `/en/` 下）。
- 文章详情自动生成目录、上一篇/下一篇、阅读时长、BlogPosting 与 BreadcrumbList 结构化数据。

## 新增开源工具

编辑 `src/data/tools.ts`，每个工具包含仓库/版本/封面等客观字段与 `content.zh` / `content.en` 两套文案（tagline、summary、overview、features、quickStart、links）。工具页自动生成 `SoftwareApplication` 结构化数据并接入首页、侧栏与 `/llms.txt`。

## 国际化约定

- 默认语言中文不带前缀，英文带 `/en/` 前缀；`localizePath(basePath, lang)` 负责映射。
- 所有界面文案集中在 `src/i18n/ui.ts`；数据文件里的文案按 `zh`/`en` 分键。
- 有对应翻译的页面自动输出 `hreflang`（`zh-CN`、`en`、`x-default`）；分类/标签页跨语言不存在一一对应，语言切换回文章列表。
- 新增语言时在 `LANGS` 增加代码并在字典与数据里补齐对应键；如有 RTL 语言需补 `dir` 处理。

## SEO / GEO 覆盖

- 每页独立 `<title>`、`description`、`canonical`、OG / Twitter Card、`hreflang`
- 构建期生成 `sitemap-index.xml`、`robots.txt`、RSS（中英文各一份）
- JSON-LD：`WebSite`、`Person`、`ProfilePage`、`BlogPosting`、`SoftwareApplication`、`ImageGallery`、`AboutPage`、`BreadcrumbList`
- `llms.txt`：面向 AI 生成式搜索的站点摘要与核心链接清单（含中英文页面、文章、工具、社交账号）
- 纯静态 HTML，正文渲染不依赖 JS；仅灯箱、主题切换、留言与访问统计使用脚本

## 主题与配色

配色取自旧站 favicon 的暖纸底色与赭红点缀（`src/styles/global.css` 的 `:root` 与 `.dark` 令牌）。主题键沿用 `qianlu.theme`，首帧前内联脚本应用暗色类避免闪白。
