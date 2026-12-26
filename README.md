# 纤璐不会玩摄影 · 个人主页

基于 Astro 的静态个人主页与博客，保留 Hexo 博客式的内容组织（文章列表、分类、标签、目录、侧栏），同时针对 SEO 与 GEO（生成式引擎优化）设计。支持简体中文与英文，中文为默认语言（根路径），英文挂在 `/en/` 下。

## 技术栈

- Astro 7（静态输出、Content Collections、`.astro` 页面）
- React 19（仅作品集灯箱 `GalleryGrid.tsx` 为岛屿，`client:load`）
- Tailwind CSS 4（`@tailwindcss/vite`，语义令牌 + 日间/夜间主题）
- `@astrojs/sitemap`、`@astrojs/rss`、`marked`
- 喵星图管理后台（`MeowStarMap-Admin`）提供文章、友链与友链申请、作品集相册、留言与访问统计接口

## 管理后台接入

环境变量（见 `.env.example`，本地默认指向 `http://127.0.0.1:8787`）：

| 变量 | 作用 |
| --- | --- |
| `ADMIN_API_BASE` | 构建期拉取文章、友链与作品集照片；不设则文章只用仓库内本地 Markdown、友链与照片为空 |
| `PUBLIC_ADMIN_API_BASE` | 浏览器端调用留言、访问统计与友链申请公开接口 |

- **构建时静态**：`src/lib/content.ts` 从 `/api/site/posts`（只返回后台维护的中文源文章）、`/api/site/friends`、`/api/site/photos`（只返回启用的作品集照片）拉取并写入静态 HTML（Markdown 由 `marked` 渲染，自动生成目录锚点）；后台不可达时文章回退到 `src/content/posts/` 本地中文 Markdown，友链与照片为空。非中文语言的译文覆盖始终取自仓库内本地 Markdown，缺失时回退中文源。后台发布内容后需重新 `npm run build` 才生效。
- **运行时动态**：页面加载时 `POST /api/site/views` 记一次访问（同会话同路径去重），并把该路径累计阅读量回填到文章头部的 `data-page-views`；文章底部与 `/guestbook/` 留言板通过 `/api/site/comments` 读取已审留言、`POST` 提交留言（蜜罐 + 待审核）。留言审核在管理后台「个人主页 → 留言管理」完成。
- 首页全屏 Hero：100svh 粉紫暮色天空（CSS/SVG 星月、云层、法阵环，不依赖图片），居中站名/标语 + 底部下滑提示；首页标语直接使用 `src/i18n/ui.ts` 的中英文默认值，友链展示在侧栏。
- 未配置 `ADMIN_API_BASE` 或后台请求失败时站点仍可用：文章回退本地中文 Markdown、友链与作品集照片为空、留言显示空状态。后台可达但返回 200 空列表时以后台为准（文章列表为空，不回退本地；照片为空时作品集显示空态），接口失败不阻塞页面。

## 常用命令

```bash
npm install
npm run dev      # 本地开发 http://localhost:4321
npm run build    # 构建静态站点到 dist/
npm run preview  # 预览构建产物
npm run check    # astro check（类型检查）
npm run test:unit        # 内容层纯函数单测（Node 内置测试）
npm run test:integration # 本地假后台 + astro build 端到端内容源集成测试
npm run test:acceptance  # 构建后运行验收断言（默认标语、已移除接口不回流）
```

## 持续集成

`.github/workflows/ci.yml` 在 push 到 `main`、pull request 与手动触发时运行（Node 22，`npm ci`），依次执行 `npm run check`、`npm run test:unit`、`npm run test:integration`、`npm run test:acceptance`（内部执行 `astro build`）。CI 不配置 `ADMIN_API_BASE`，构建期自动回退本地中文 Markdown；集成测试只监听本机临时端口，不依赖外网。

## 部署

`.github/workflows/deploy-site.yml` 在 push 到 `main` 且改动 `src/**`、`public/**`、`astro.config.mjs`、`package*.json` 或该工作流文件时运行，也支持手动 `workflow_dispatch`。

- **必需 Secrets**：`FTP_HOST`、`FTP_USER`、`FTP_PASSWORD`；可选 `FTP_PORT`（默认 `21`）、`FTP_REMOTE_DIR`（默认 `/`）。FTP 账号需 chroot 到 `www.qianqianlulu.cn` 站点根目录，根目录即 FTP 根。
- **构建参数**：工作流注入 `ADMIN_API_BASE=https://api.qianqianlulu.cn` 与 `PUBLIC_ADMIN_API_BASE=https://api.qianqianlulu.cn`，构建期从生产公开接口拉取文章、友链与作品集照片（接口不可达时文章回退本地中文 Markdown、友链与照片为空），浏览器端留言、访问统计与友链申请也调用该公开接口。
- **同步规则**：`npm ci` + `npm run build` 后使用 `lftp` 显式 TLS（自签名证书不校验）同步 `dist/` 到远端目录，`mirror -R --continue --delete --verbose`，失败最多重试 5 次；同步时通过 `--exclude-glob` 保留站点根目录的 `.user.ini`、`.well-known`、`.htaccess`，其余旧文件会被清理。
- **线上校验**：构建产物上传后校验 `https://www.qianqianlulu.cn/` 的 `index.html` 与本次 `dist/index.html` 一致、`/links/` 与 `/en/` 返回 200，并抽查 `dist/_astro` 下 ASCII 资源名的线上字节数（跳过中文目录，避免 URL 编码误报）。
- **缺少 Secrets 时**：仍然完成构建，但跳过上传与线上校验，输出 warning 并写入 step summary，工作流不会误报部署成功。

## 上线前必改

1. `astro.config.mjs` 的 `site` 与 `src/data/site.ts` 的 `SITE.url` 改成实际域名（canonical、hreflang、sitemap、RSS、JSON-LD、robots 都从这里取）。
2. 若更换部署路径/域名后，把站点提交到百度搜索资源平台 / IndexNow / Google Search Console，并提交 `/sitemap-index.xml`。

## 目录结构

```text
public/
├── projects/        # 开源工具封面
└── favicon.svg
src/
├── content/posts/   # 中文源文章（后台不可达时兜底）与非中文译文覆盖 Markdown
├── content.config.ts
├── data/
│   ├── tools.ts     # 开源工具数据（中英文内容）
│   ├── journey.ts   # 摄影之路四阶段
│   ├── social.ts    # 社交平台链接
│   └── site.ts      # 站点名、作者、占位域名
├── i18n/
│   ├── ui.ts        # 中英文界面文案字典
│   └── utils.ts     # 语言路径映射 localizePath
├── layouts/BaseLayout.astro   # head meta / hreflang / OG / JSON-LD / 主题脚本 / 访问统计
├── components/      # Header、Footer、Sidebar、PostCard、ToolCard、Breadcrumbs、Comments、FriendLinkApplication、GalleryGrid
├── lib/             # 日期格式、阅读时长、RSS；content.ts 后台内容层（文章/友链/照片）、photoTypes.ts 相册类型、posts/ 文章来源策略、api.ts 公开接口地址
├── pages/
│   ├── [...slug].astro     # 全部内容路由（含首页/文章/留言板/友情链接申请等，中英文由 getStaticPaths 生成）
│   ├── 404.astro
│   ├── robots.txt.ts
│   ├── llms.txt.ts
│   ├── rss.xml.ts / en/rss.xml.ts
└── styles/global.css
```

## 写文章

中文是唯一源文章：配置了 `ADMIN_API_BASE` 时，文章以管理后台「个人主页 → 主页文章」为准（后台只维护中文，正文写 Markdown，slug 即 `translationKey`）；未配置或后台不可达时回退到 `src/content/posts/` 本地中文 Markdown。

在 `src/content/posts/` 下新建中文 Markdown 作为源文章；其它语言的译文不是必需项，需要覆盖时放一份同 `translationKey` 的该语言 Markdown：

```yaml
---
title: '标题'
description: '摘要，会写进 description 与卡片'
pubDate: 2026-12-16
lang: zh              # 源文章固定 zh；译文覆盖填目标语言（如 en）
translationKey: 'my-post'   # 决定 URL：/posts/my-post/ 与 /en/posts/my-post/
category: '开源工具'
tags: ['标签一', '标签二']
cover: '/projects/nikki-cover.webp'   # 可选
draft: false          # 可选，true 不生成页面
---
```

- 文章 URL 取 `translationKey`，与文件名无关；每个 `LANGS` 语言都会生成 `/posts/<slug>/` 与 `/en/posts/<slug>/` 等路由。
- 非中文语言的译文覆盖用同 `translationKey` + 目标 `lang` 的本地 Markdown，覆盖 `title` / `description` / `body` / `category` / `tags` / `cover`；发布日期沿用中文源，保证各语言列表与上一篇/下一篇顺序一致。
- 没有译文覆盖时，该语言页面照常生成，标题、摘要、正文、分类、标签回退中文源，界面文案仍用对应语言语言包。
- 分类页、标签页按各语言实际展示的文章自动生成（中文 `/categories/xxx/`、`/tags/xxx/`，英文在 `/en/` 下）。
- 文章详情自动生成目录、上一篇/下一篇、阅读时长、BlogPosting 与 BreadcrumbList 结构化数据；评论目标仍是 `post:<translationKey>`。

## 作品集照片

作品集照片由管理后台「个人主页 → 相册管理」托管，仓库不再保存 `public/photos` 与 `src/data/photos.json`，站点只保存数据的展示逻辑。

- 构建期 `getPhotos()` 调用 `${ADMIN_API_BASE}/api/site/photos`，拿到启用照片后写入首页预览（前 8 张）、`/gallery/` 作品集灯箱、关于页「摄影之路」配图（按 `photo-09/10/20/04` 的 `photoId` 匹配）以及默认 `og:image`（首张照片 4k `src`，没有照片时回退 `/projects/nikki-cover.webp`）。
- 照片结构为 `Photo { id, title, width, height, sortOrder, sizes }`，`sizes['2k']` / `sizes['4k']` 均包含 `sources`（如 `image/avif`、`image/webp` 的后端绝对 URL 数组）、`src` 回退图与 `pixelWidth`；`GalleryGrid.tsx` 与首页/关于页 `<picture>` 按 `sources` 顺序渲染，`<img src>` 指向 `src`，新照片只有 webp 一个 source 时同样正常展示。
- 未配置 `ADMIN_API_BASE`、接口不可达、非 2xx 或返回空列表时照片为空数组：作品集显示空态、首页显示空态、关于页省略配图，构建不报错。
- 迁移上线顺序：**先部署新版后端并执行后端 `photos:import`** 把旧照片导入 `SITE_UPLOAD_DIR` 与 `site_photos`，**再发布新版站点**；新站点不再携带 `/photos` 静态目录，部署时镜像同步会清理线上旧的静态照片。

## 友情链接申请

前台入口为 `/links/` 与 `/en/links/`（`[...slug].astro` 的 `links` 分支，表单纯前端组件 `src/components/FriendLinkApplication.astro`），主页侧栏友链卡片与页脚始终提供入口，即使当前没有友链也能发现。

- 页面展示本站友链信息（`SITE.brand`、`SITE.url`、按语言维护的描述、`/favicon.svg` 头像）与申请要求：对方需先在贵站挂上指向 `https://www.qianqianlulu.cn/` 的友链，提交时服务端会抓取贵站页面自动检测。
- 申请表单字段：站点名称（必填，≤80）、站点地址（必填，`http(s)://`）、站点描述（可选，≤300）、头像地址（可选，`http(s)://` 或站内 `/…` 路径，≤500），以及隐藏蜜罐字段。
- 浏览器直接请求 `${PUBLIC_ADMIN_API_BASE}/api/site/friend-applications`：成功后提示「申请已提交，等待审核」并清空表单；失败直接展示后端 `error.message`（未检测到友链、站点不可达、重复申请、限流等）。
- 当前友链来自构建期 `getFriendLinks()`（`GET /api/site/friends`）；审核通过后由管理后台写入友链列表，重新构建后展示在本页与侧栏。

## 新增开源工具

编辑 `src/data/tools.ts`，每个工具包含仓库/版本/封面等客观字段与 `content.zh` / `content.en` 两套文案（tagline、summary、overview、features、quickStart、links）。工具页自动生成 `SoftwareApplication` 结构化数据并接入首页、侧栏与 `/llms.txt`。

## 国际化约定

- 默认语言中文不带前缀，其它语言带 `/<lang>/` 前缀；`localizePath(basePath, lang)` 负责映射。
- 语言清单与元数据集中在 `src/i18n/ui.ts`：`LANGS`、`DEFAULT_LANG`、`HTML_LANG`、`OG_LOCALE`、`LANG_META`（语言切换入口显示名等）。页面/布局/组件不再写死中英文分支，hreflang、`og:locale`、JSON-LD `inLanguage`、RSS language、语言切换入口、页面标题与描述都从这些配置和 `ui` 字典生成。
- 新增一种语言时按以下接入点补齐：
  1. `src/i18n/ui.ts`：在 `LANGS` 增加语言代码（`Lang` 类型自动扩展），补齐 `HTML_LANG`、`OG_LOCALE`、`LANG_META`，以及 `ui` 中该语言的完整字典；各语言字典的 `langNames` 需补「其它语言在当前界面语言下的称呼」。
  2. `src/lib/format.ts`：在 `LANG_FORMATS` 补该语言的日期、月份与阅读时长口径。
  3. `src/data/tools.ts`、`journey.ts` 等按 `Record<Lang, ...>` 组织的数据文件补齐该语言内容；`content.config.ts` 的文章 schema 语言枚举直接跟随 `LANGS`。
  4. 本地译文覆盖：在 `src/content/posts/` 放同 `translationKey` + 目标 `lang` 的 Markdown；没有覆盖时该语言页面照常生成并回退中文源。
  5. 目前 RSS 路由 `/rss.xml`、`/en/rss.xml` 仍是静态端点文件，新增语言需补对应 `src/pages/<lang>/rss.xml.ts`（或后续改为按 `LANGS` 生成的动态端点）。
- 文章正文采用「单一源语言 + 缺失回退」：中文是唯一源文章（后台只管中文），非中文优先用本地译文覆盖，缺失回退中文源，但该语言 URL、界面语言包、RSS、hreflang 照常生成。内容层拆为来源策略（后台 API / 本地 Markdown / 回退组合）、译文覆盖提供器与语言视图合成纯函数（`src/lib/posts/`）。
- 有对应翻译的页面自动输出 `hreflang`（遍历 `LANGS` 生成 `HTML_LANG`，`x-default` 指向 `DEFAULT_LANG`）；分类/标签页跨语言不存在一一对应，语言切换回文章列表。
- `llms.txt` 的页面清单是人工维护的双语参考文本，新增语言时按需补充；工具与文章列表已按 `LANGS` 自动生成。
- 如有 RTL 语言需补 `dir` 处理（当前布局未含 RTL 适配）。

## SEO / GEO 覆盖

- 每页独立 `<title>`、`description`、`canonical`、OG / Twitter Card、`hreflang`
- 构建期生成 `sitemap-index.xml`、`robots.txt`、RSS（中英文各一份）
- JSON-LD：`WebSite`、`Person`、`ProfilePage`、`BlogPosting`、`SoftwareApplication`、`ImageGallery`、`AboutPage`、`BreadcrumbList`
- `llms.txt`：面向 AI 生成式搜索的站点摘要与核心链接清单（含中英文页面、文章、工具、社交账号）
- 纯静态 HTML，正文渲染不依赖 JS；仅灯箱、主题切换、留言、友链申请与访问统计使用脚本

## 主题与配色

配色取自旧站 favicon 的暖纸底色与赭红点缀（`src/styles/global.css` 的 `:root` 与 `.dark` 令牌）。主题键沿用 `qianlu.theme`，首帧前内联脚本应用暗色类避免闪白。
