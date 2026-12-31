# 纤璐不会玩摄影 · 开源项目与摄影博客

[中文站](https://www.qianqianlulu.cn/) · [English](https://www.qianqianlulu.cn/en/) · [本站源码](https://github.com/QianQianLuLu1/QianLu-Personal-Website)　｜　[本地开发](#常用命令) · [架构](#技术栈) · [内容维护](#内容维护) · [部署](#部署)

纤璐不会玩摄影与本兮味的紫诏共同维护这个中英双语网站。在这里体验三款开源工具的交互示例，浏览摄影作品，查阅《无限暖暖》PC 指南。

`Astro 7 SSR`　`Node.js ≥ 22.23.4`　`React 19`　`TypeScript`　`Tailwind CSS 4`

## 开源项目

[![首页开源项目展区，左侧是喵星图相册，右侧是瞬选灵眸选片和暖暖诊所模拟报告](docs/images/projects.webp)](https://www.qianqianlulu.cn/#tools)

| 项目 | 站内体验 | 源码 | 正式版 |
| --- | --- | --- | --- |
| 喵星图 | [切换相册布局，查看原片参数](https://www.qianqianlulu.cn/tools/meowstarmap/) | [MeowStarMap](https://github.com/QianQianLuLu1/MeowStarMap) | [3.0.0 · Windows](https://github.com/QianQianLuLu1/MeowStarMap/releases/tag/MeowStarMap-3.0.0) |
| 瞬选灵眸 | [比较连拍，试选一张做头像](https://www.qianqianlulu.cn/tools/flashgaze/#overview) | [FlashGaze](https://github.com/QianQianLuLu1/FlashGaze) | [0.3.0 · 摄影技能包](https://github.com/QianQianLuLu1/FlashGaze/releases/tag/skill-v0.3.0) |
| 暖暖诊所 | [对照延迟、丢包率和帧率](https://www.qianqianlulu.cn/tools/nikki-doctor/#overview) | [Nikki Doctor](https://github.com/QianQianLuLu1/infinity-nikki-doctor) | [0.11.0 · 排障技能包](https://github.com/QianQianLuLu1/infinity-nikki-doctor/releases/tag/v0.11.0) |

[更多 GitHub 项目](https://github.com/QianQianLuLu1?tab=repositories) · [维护工具资料](#新增开源工具) · [更新版本与下载链接](#维护更新日志)

## 站点一览

<table>
  <tr>
    <td width="84%"><a href="docs/images/home.webp"><img src="docs/images/home.webp" alt="浅色桌面首页，主按钮进入开源项目，副按钮进入最新文章" width="100%"></a></td>
    <td width="16%"><a href="docs/images/mobile.webp"><img src="docs/images/mobile.webp" alt="暗色手机首页的纵向项目列表与源码入口" width="100%"></a></td>
  </tr>
</table>

<details>
<summary>页面入口、关于页和双语内容维护</summary>

简体中文使用根路径，英文使用 `/en/` 前缀。

| 入口 | 读者可以做什么 | 维护位置 |
| --- | --- | --- |
| [作品集](https://www.qianqianlulu.cn/gallery/) | 按题材筛选照片，查看大图和拍摄参数，分享单张作品 | [相册与拍摄资料](#作品集照片) |
| [文章](https://www.qianqianlulu.cn/posts/) | 按年份、分类或标签找文章，跨语言搜索摄影笔记和计算机科普 | [中文稿与译文](#写文章) |
| [开源工具](https://www.qianqianlulu.cn/tools/) | 查看使用指南、安装步骤与版本记录 | [工具资料](#新增开源工具) |
| [关于](https://www.qianqianlulu.cn/about/) | 认识两位维护者，找到摄影、文章和工具入口 | [站点与人物简介](#关于页) |
| [留言板](https://www.qianqianlulu.cn/guestbook/) · [友链](https://www.qianqianlulu.cn/links/) | 给作者留言、评论文章或申请交换友链 | [公开表单](#浏览器请求) |

### 关于页

从首页的维护者卡片可直达个人简介。关于页把项目入口放在摄影和文章之前。下面的本地预览未连接相册，摄影入口指向摄影手记。

![关于页的项目封面、摄影和文章导览](docs/images/about.webp)

</details>

## 常用命令

在含 [package.json](package.json) 的博客根目录使用 **Node.js ≥ 22.23.4** 和 **npm ≥ 9.6.5**。首次运行或锁文件变化时，用 `npm ci` 安装依赖。

```sh
npm ci
npm run dev
```

打开 [localhost:4321](http://localhost:4321/#tools) 即可预览项目、本地文章与译文。要接入图库、友链、留言和统计，按[管理后台接入](#管理后台接入)配置 [.env.example](.env.example) 中的地址并重启开发服务器。

<details>
<summary>检查、测试、构建与启动命令</summary>

| 命令 | 用途 |
| --- | --- |
| `npm run check` | 运行 Astro 类型和模板检查 |
| `npm run test:unit` | 用 Node 测试文章、照片、搜索、表单及站点信息等逻辑 |
| `npm run test:integration` | 构建博客并在本机随机端口启动模拟后台和 SSR 服务，验证数据来源、空列表、异常回退、译文与缓存 |
| `npm run test:acceptance` | 重新构建并以本地文章运行 SSR 验收，检查双语页面、样式与搜索引擎端点 |
| `npm run test:browser` | 构建后在 Chromium、Firefox 和 WebKit 中回归导航、搜索、滚动、图库、表单和无脚本阅读 |
| `npm run build` | 生成 `dist/client/` 和 `dist/server/entry.mjs` 等服务端文件 |
| `npm run preview` | 在构建成功后预览本地 `dist/` |
| `npm start` | 在[部署目录](#运行-node-服务)中启动 `./server/entry.mjs`，有 `.env` 时加载该文件 |

在源码根目录执行 `npm run build` 后，可用 `node --env-file-if-exists=.env ./dist/server/entry.mjs` 直接启动构建产物。部署目录的 `server/` 则与 `package.json` 同级。

集成、验收和浏览器测试都会重新构建 `dist/`。在同一工作目录并行运行可能覆盖彼此的产物。[集成测试](scripts/integration/contentSource.test.mjs)把浏览器接口地址设为 `https://public.example.test`。测试后如需预览或部署，请按目标环境重新构建。

</details>

<details>
<summary>运行浏览器回归，按引擎或交互筛选用例</summary>

缺少 Playwright 浏览器时，可用 `npx playwright install chromium firefox webkit` 安装。[浏览器测试](scripts/browser/motion.test.mjs)使用本地 SSR、模拟图库与拦截的表单响应。已有最新构建时，可以直接执行 `node --test scripts/browser/motion.test.mjs`。环境变量 `BROWSER_ENGINE` 可设为 `chromium`、`firefox` 或 `webkit`，只运行指定引擎。触屏滑动使用 Chromium 的触控事件模拟。

要单独检查交互，可以在最新构建上执行 `node --test --test-name-pattern="灯箱|搜索|折叠|截图|减少动效" scripts/browser/motion.test.mjs`。主测试会加载[连续操作](scripts/browser/continuity.mjs)、[跨页导航](scripts/browser/navigation.mjs)、[搜索与表单](scripts/browser/feedback.mjs)、[图片与手势](scripts/browser/media-continuity.mjs)和[喵星图](scripts/browser/meow.mjs)用例，采集过渡帧、元素位置和焦点。覆盖输入法组词、慢图与脚本延迟、加载失败、浏览器前进和返回、运行时切换减少动效，以及 320 至 1920 像素的双语布局。Chromium 还会统计连续 20 次改词引发的布局次数，上限为 44 次。

</details>

## 技术栈

[Astro 7](astro.config.mjs) 使用 `output: 'server'` 和 `@astrojs/node` 的 standalone 模式。常驻 Node 进程按请求渲染双语页面，React 19 为首屏、摄影之路、计数器和图库提供交互。

```mermaid
flowchart TD
    PostAPI["后台发布的中文文章"] --> Posts["按发布状态与选稿规则合并"]
    Local["本地 Markdown、随站稿与译文"] --> Posts
    Posts -->|双语文章| Site["Astro 服务端渲染"]
    Posts --> Index["搜索索引、RSS 与站点地图"]
    Media["后台照片、友链与统计"] --> Site
    Config["项目资料、版本记录与双语文案"] --> Site
    Site --> Reader["读者浏览器"]
    Reader -->|按需加载| UI["React 图库与摄影之路"]
    Reader -->|留言、访问统计、友链申请| PublicAPI["后台公开接口"]
```

<details>
<summary>渲染时机、样式、内容集合与源码目录</summary>

首页的照片预览由服务端渲染。首屏和有照片的独立图库在页面加载时水合，摄影之路与计数器在靠近或进入视口时水合。

- 样式和交互使用 Tailwind CSS 4、Lucide、Framer Motion 与 GSAP。Inter Variable 和 Noto Sans SC Variable 字体由 Fontsource 随站点打包。
- Astro Content Collections 读取本地文章，`marked` 渲染正文，`@astrojs/rss` 生成订阅源。站点地图通过自定义端点生成。

### 目录结构

| 路径 | 维护内容 |
| --- | --- |
| [public/](public/) | `projects/` 工具封面、`bg/` 图片、`favicon.svg` 和 `favicon.ico` |
| [src/content/posts/](src/content/posts/) | 中文源文章与英文译文，字段由 [content.config.ts](src/content.config.ts) 校验 |
| [src/data/](src/data/) | 站点设置、工具、摄影阶段、照片补充资料、维护者、社交平台和[搜索文案](src/data/search.ts) |
| [src/i18n/](src/i18n/) | `ui.ts` 中的语言元数据与界面文案，`utils.ts` 中的本地化路径映射 |
| [src/layouts/BaseLayout.astro](src/layouts/BaseLayout.astro) | 页面头部、语言链接、JSON-LD、主题和访问统计 |
| [src/components/](src/components/) | 导航、侧栏、文章卡片、搜索、留言、友链申请、图库及 `portfolio/` 视觉组件 |
| [src/lib/](src/lib/) | 内容读取、`posts/` 来源和相关阅读、`photos.ts` 照片处理、`search.ts` 检索、`feed.ts` 订阅源及 `sitemap.ts` 站点地图 |
| [src/pages/](src/pages/) | 中英文通配路由、404 页面、RSS、站点地图、`robots.txt`、`llms.txt` 和 [search-index.json.ts](src/pages/search-index.json.ts) 等端点文件 |
| [src/middleware.ts](src/middleware.ts) | 页面尾斜杠重定向及 HTML 缓存头 |
| [src/styles/](src/styles/) | `portfolio.css` 提供主题和视觉样式，`global.css` 包含页面和阅读样式，`motion.css` 提供共享动效 |

</details>

## 管理后台接入

服务端与浏览器分别访问喵星图管理后台（MeowStarMap-Admin），两个地址可独立配置。

| 变量 | 生效位置 | 未设置时的行为 |
| --- | --- | --- |
| `ADMIN_API_BASE` | 服务端读取文章、友链、照片和站点统计，生产环境通过进程环境或部署目录的 `.env` 提供 | 使用本地中文文章和配套译文，友链和照片为空，隐藏站点汇总统计 |
| `PUBLIC_ADMIN_API_BASE` | 构建时写入浏览器调用的公开地址，供留言、页面访问计数和友链申请使用 | 默认 `http://127.0.0.1:8787`，生产构建时使用读者能访问的地址 |
| `SITE_DATA_CACHE_TTL_SECONDS` | 每个 SSR 进程独立缓存数据，单位为秒 | 开发环境 2 秒，生产环境 60 秒。设为 `0` 关闭复用 |

服务端配置变更后重启进程，公开地址变更后重新构建。示例文件指定了两个后台地址和 60 秒缓存。

<details>
<summary>服务端接口、缓存与异常回退</summary>

### 服务端数据与回退

[环境变量读取逻辑](src/lib/runtimeEnv.ts) 优先采用进程中已有的值，包括空字符串，再尝试读取 `import.meta.env`。

[页面入口](src/pages/%5B...slug%5D.astro) 并行请求四类数据。[内容层](src/lib/content.ts) 在缓存有效期内复用同一类请求，过期后由下一次访问刷新。后台 GET 请求默认超时 5 秒，失败时得到的回退内容也可能保留至缓存到期。

| 后台接口 | 响应与异常处理 |
| --- | --- |
| `GET /api/site/posts` | 根据[选稿规则](#写文章)合并后台中文稿与本地稿件。英文译文始终从本地匹配 |
| `GET /api/site/friends` | 按后台顺序显示友链，失败时使用空列表 |
| `GET /api/site/photos` | 从返回的有效照片生成预览和图库，失败时使用空列表 |
| `GET /api/site/stats` | `totalViews` 和 `todayViews` 都需为有限数值，`asOf` 可选。计数去掉小数部分，负数按零显示。请求失败或计数无效时隐藏站点汇总统计 |

</details>

<details>
<summary>浏览器如何提交留言、访问统计与友链申请</summary>

### 浏览器请求

显式将 `PUBLIC_ADMIN_API_BASE` 设为空字符串时，留言和友链申请使用同源路径，浏览器跳过访问统计。

- 文章下方与 `/guestbook/` 通过 `/api/site/comments` 读取和提交留言。文章目标为 `post:<translationKey>`。读取失败可原地重试，成功且列表为空时显示空状态。提交返回 HTTP 201 后提示等待审核并清空所提交的正文，保留等待期间新写的内容。
- 页面通过 `POST /api/site/views` 获取当前路径的访问量。增量请求成功后，浏览器尝试把路径记入 `sessionStorage`。同一会话再次读到该记录时，仍会请求计数并发送 `increment: false`。文章页用返回的 `views` 更新阅读量。
- 友链表单向 `/api/site/friend-applications` 提交申请，字段和错误处理见[友情链接申请](#友情链接申请)。

</details>

## 内容维护

| 要更新的内容 | 从哪里开始 | 何时生效 |
| --- | --- | --- |
| 后台中文稿、作品、友链 | 管理后台 | 公开接口返回变更后，下一次服务端缓存刷新 |
| 本地文章、随站稿、英文译文 | [src/content/posts/](src/content/posts/) | 重新构建并部署，中文源需符合选稿规则 |
| 拍摄参数、工具导览、维护者资料 | [src/data/](src/data/) | 重新构建并部署 |
| 站点简介与中英文导航 | [src/i18n/ui.ts](src/i18n/ui.ts) | 重新构建并部署 |

<details>
<summary>发布文章、关联英文译文与随站稿</summary>

### 写文章

博客从 [`GET /api/site/posts`](src/lib/posts/adminApiSource.ts) 的 `items` 中读取中文稿，接收 `lang: zh` 或未指定语言的条目。`translationKey` 决定文章路径，并关联本地译文。文件名可沿用 `<translationKey>-zh.md` 和 `<translationKey>-en.md`。

**只改本地稿不会覆盖后台发布的普通中文文章。** 发布修订时一并更新后台稿和已有的本地稿，可让线上内容与离线预览保持一致。

| 服务端读取结果 | 采用的中文稿 |
| --- | --- |
| 接口成功返回中文稿 | 采用后台已发布的条目，补入后台缺少的本地随站稿。仅[喵星图 3.0 专题](#喵星图-30-专题)会额外比较修订日期 |
| 接口成功，但没有中文稿 | 只显示本地随站稿，普通下架文章保持隐藏 |
| 未配置后台或请求失败 | 使用所有未标记为草稿的本地中文稿，包括普通文章和随站稿 |

在 [src/content/posts/](src/content/posts/) 中维护本地稿件。文件以 YAML 元数据开头，正文紧跟第二条分隔线。

```yaml
---
title: '标题'
description: '用于页面描述和文章卡片的摘要'
pubDate: 2026-12-16
lang: zh
translationKey: 'my-post'
category: '开源工具'
tags: ['标签一', '标签二']
cover: '/projects/nikki-cover.webp'
draft: false
bundled: false
---
```

- `tags`、`cover`、`draft`、`bundled` 和 `updatedDate` 可选。`draft: true` 仅排除这份本地稿件，不影响后台同键文章。`bundled` 默认为 `false`，只对本地中文稿生效。
- 示例对应 `/posts/my-post/` 和 `/en/posts/my-post/`。同一语言下的键应唯一。只有选中的中文稿存在时，同键的 `lang: en` 译文才会展示。
- 译文可覆盖标题、摘要、正文、标签、封面和普通分类。发布日期、更新日期及[计算机科普专栏](#计算机科普与相关阅读)的归属由中文稿决定。缺少译文时，英文页面保留英文导航并显示中文内容。
- 分类和标签页按实际显示的分类与标签生成，不存在的分类或标签返回 404。

### 喵星图 3.0 专题

仅 `meowstarmap-3-0` 使用[按日期选稿](src/lib/posts/postViews.ts)。后台已发布同键文章时，比较双方的 `updatedDate`，缺失时取各自的 `pubDate`。只有[中文本地稿](src/content/posts/meowstarmap-3-0-zh.md)严格较新才替换内容，首次发布时间沿用后台。时间相同、后台较新或日期无法比较时采用后台稿。

该专题未设置 `bundled`。后台成功返回的中文列表中缺少该键时，两种语言的文章和工具详情中的专题入口一起隐藏。未配置后台或请求失败时，仍能从本地稿读取专题。

同步修改[英文稿](src/content/posts/meowstarmap-3-0-en.md)时保留相应位置的 `<!-- meow:… -->` 标记。[专题组件](src/components/meow/Article.astro)只为这篇文章的指定标记插入图解。除架构、流程、插槽和权限外，`runtime` 对照三类插件的运行位置，`decoder` 对照两代解码器，`staging` 展示四种文件入库结果，`limits` 展示媒体与网络配额。普通后台 Markdown 可直接接管，无须复制图解。插槽与权限说明在 [meowApi.ts](src/data/meowApi.ts) 中维护。

### 计算机科普与相关阅读

中文稿的分类为 **计算机科普** 时，首页和文章列表页显示专栏入口。中文路径为 `/categories/计算机科普/`，英文路径为 `/en/categories/Computer%20Guides/`。即使缺少译文或译文填写了其他分类，英文站也统一归入 `Computer Guides`。

暖暖诊所的三篇中文指南设置了 `bundled: true`。构建时收录本地稿件，服务端在读取文章时按上述规则合并。文章列表、站内搜索、相关阅读、RSS 和站点地图共用合并后的文章。

- 后台下架同键指南后，本地随站稿会重新显示。要让下架在接口正常时生效，移除中文稿的 `bundled` 标记并重新部署。若还要在后台故障时隐藏本地稿，可将中文稿设为 `draft: true`。
- 暖暖诊所详情页通过 `guideSlugs` 引用已公开的文章，标题和链接跟随当前语言。添加或替换指南时同步调整此列表。

文章字数和阅读时间按正文语言计算。英文站展示中文原文时，以中文字符数估算阅读时长，并为正文标记 `lang="zh-CN"`。站点导航使用英文，Markdown 正文里的链接保留原地址。

文章版权声明和评论区之间最多显示三篇相关阅读。以中文原文的分类和标签判断关联，优先同分类，再按共同标签数量和发布日期倒序排列。仅推荐有共同分类或标签的文章，排除自身和重复链接，没有结果时隐藏。链接始终保留读者当前的语言。

</details>

<details>
<summary>文章目录、阅读辅助与搜索索引</summary>

### Markdown 渲染与文章目录

正文使用 `marked` 的 GitHub 风格 Markdown。渲染器为标题生成锚点，同名标题追加序号。目录收录二、三级标题，滚动时通过 `aria-current="location"` 标识当前章节。表格和代码块支持横向滚动，支持剪贴板的浏览器可复制代码。

### 阅读体验增强

- 正文末行进入视口时，阅读进度达到 100%。版权、推荐和异步加载的评论都不计入阅读进度。文章和工具详情的桌面目录共用章节指示条。文章滚动超过 420 像素后显示回顶按钮，回顶时键盘焦点回到标题。
- 正文末尾的版权卡展示作者、标题、原文链接、日期和 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 许可。原文链接可直接访问，在支持剪贴板的环境中也可一键复制。
- 距最后更新（`updatedDate ?? pubDate`）严格超过 180 天时，在正文上方显示过期提醒。[文章辅助函数](src/lib/article.ts)维护日期判断和许可信息，[边界测试](scripts/article.test.mjs)覆盖恰好 180 天的情况。

### 站内搜索

点击导航中的搜索入口或按 Ctrl+K（macOS 使用 Cmd+K）。上下方向键选择结果，回车打开，Esc 关闭。

[搜索弹窗](src/components/SearchDialog.astro)首次打开时获取 `/search-index.json`，在同一页面内复用结果。[搜索索引](src/pages/search-index.json.ts)包含中英文文章的标题、摘要、分类、标签、路径和最多 3,000 个字符的正文纯文本，生成时会剔除代码块等内容。结果可跨语言显示。

- 网络错误、非 2xx 响应或 JSON 解析失败后，重新打开弹窗会重试。
- 索引生成异常时，服务端记录警告并返回 HTTP 200 和空数组。弹窗会复用这个空结果，重新打开不会触发新请求。排查时可查看服务端日志和接口响应。端点的 HTTP 缓存为 `public, max-age=60`，与 SSR 进程的内容缓存分别生效。

</details>

<details>
<summary>管理作品集、单张照片链接与拍摄参数</summary>

### 作品集照片

博客按 `GET /api/site/photos` 返回的顺序展示有效作品。[照片处理逻辑](src/lib/photos.ts)按 ID 合并补充资料。

- 照片数据包含 `id`、`title`、`width`、`height`、`sortOrder` 和 `sizes`。每个尺寸包含回退地址 `src`、宽度 `pixelWidth` 和按顺序提供的 `sources` 数组。数组中的每项包含 MIME 类型 `type` 和图片地址 `url`，详见 [PhotoSource](src/lib/photoTypes.ts)。
- 缺少有效 ID 或 `sizes['2k'].src` 的记录会被跳过。同一 ID 只保留首条有效记录。若缺少可用的 `4k` 版本，则使用 `2k`。
- 首页预览前 8 张照片。预览和摄影阶段均使用 2K 图，摄影阶段只显示与 [journey.ts](src/data/journey.ts) 中 ID 匹配的照片，找不到图片时仍展示阶段说明。
- 首页缩略图链接到 `/gallery/#photo=<编码后的照片 ID>`，英文版以 `/en/gallery/` 开头。首页移除加载失败的缩略图，全部失效时隐藏预览区。独立图库会按可用照片重新计算总数和各分类数量。
- 直达单张照片时，[原生弹窗](src/components/PhotoDialog.astro)先展示可关闭的预览，React 就绪后接管同一个弹窗。即使 2K 预览失效，仍会尝试加载 4K 图。
- [灯箱](src/components/portfolio/PhotoViewer.tsx)在新照片解码前保留上一张画面，高清图成功后淡入，失败时保留预览。左右滑动或方向键在当前分类内循环，翻页更新当前地址。按 Esc 关闭后，焦点回到打开灯箱的按钮。通过链接直达或原按钮已移除时，焦点回到图库标题。
- 没有可用照片时，首页保留摄影之路。独立图库优先链接到最新的「摄影」分类文章，缺少这类文章时链接到首页摄影之路。

### 补充分类与拍摄参数

从 `GET /api/site/photos` 的 `items[].id` 取得照片 ID。在[照片资料表](src/data/photoDetails.ts)已有的 `PHOTO_DETAILS` 对象内按 ID 添加条目，重新构建和部署后生效。下例展示包含一条记录的完整声明。用真实 ID 和已核实的值替换示例，未知字段直接省略。

```ts
export const PHOTO_DETAILS: Readonly<Record<string, PhotoDetails>> = {
  'example-id': {
    categories: ['street', 'night'],
    shooting: {
      camera: '相机型号', lens: '镜头型号', focalLengthMm: 35,
      aperture: 2.8, shutter: '1/125', iso: 400, takenAt: '2026-01-01'
    }
  }
};
```

- 每张作品可以有多个分类。支持 `portrait` 人像、`landscape` 风景、`street` 街拍、`night` 夜景、`game` 游戏摄影、`other` 其他。未分类作品在「全部」中可见。没有任何分类时省略筛选栏。
- `focalLengthMm` 为毫米数，`aperture` 为光圈值，`shutter` 为以秒为单位的字符串（如 `'1/125'` 或 `'2.5'`），`iso` 为正整数，`takenAt` 为拍摄地日历日期 `YYYY-MM-DD`。不录入定位、序列号等隐私信息。
- 博客也接受后台按相同结构返回的可选字段 `categories` 和 `shooting`。有效的后台分类列表优先，拍摄参数逐项优先使用后台有效值，本地表只补缺失或无效项。没有有效参数就隐藏拍摄信息按钮。资料表不改变照片顺序，不能发布图片。

</details>

<details>
<summary>新增开源工具、更新日志与喵星图图文导览</summary>

### 新增开源工具

在 [tools.ts](src/data/tools.ts) 中扩展 `Tool.slug` 和 `TOOLS`，填写中英文名称、仓库地址、封面、开发语言、许可证、运行平台、关键词、更新日志 `changes` 和双语 `content`。在 [ui.ts](src/i18n/ui.ts) 中补齐两种语言的 `about.projects`。首页和关于页共用一句用途说明。可选字段 `website` 在工具卡片上增加官网入口，`updatedAt`（YYYY-MM-DD）记录工具资料的实际修改日期，供站点地图生成 `lastmod`。

普通工具页的 `quickStart` 按顺序显示安装步骤，`standalone: true` 的命令收在折叠区。瞬选灵眸的技能包和独立 CLI 分开安装。暖暖诊所的通用包和平台包任选其一。旧教程保留对应的版本、命令和示例报告。

| 示例 | 展示方式 | 数据来源 |
| --- | --- | --- |
| [连拍选片](src/components/SelectionPreview.astro) | 单选框即时响应，头像在目标样片解码后交接。无脚本时仍可切换 | 喵星图示例图库 |
| [卡顿排查](src/components/NetworkReport.astro) | 悬停、点按或用方向键每次移动 2 秒，同步对照三条曲线。初始定位到第 18 秒 | 暖暖诊所 0.11.0 的[模拟报告](https://github.com/QianQianLuLu1/infinity-nikki-doctor/blob/v0.11.0/evidence/quality-review/packet-loss.html) |

重新构建后，主页、工具列表、详情页、侧栏、关于页、站点地图与 `/llms.txt` 使用这些数据。工具详情页输出 `SoftwareApplication` 结构化数据。

### 维护更新日志

[toolChanges.ts](src/data/toolChanges.ts) 为每个工具保存双语记录。每条记录包含不带 v 的版本号 `version`、状态 `status`、来源链接 `url` 和 `summary.zh`、`summary.en`。发行页和附件用于确认可下载版本，仓库日志和源码用于确认开发进展。网站在构建时打包这些资料，访问页面时不会向 GitHub 查询最新版本。

| 状态 | 收录规则 |
| --- | --- |
| `development` | 已公开源码但未发布，排在最前，链接到对应源码变更，省略发布日期 |
| `stable` | 有正式安装包的发行页，填写实际发布日期 `date` |
| `beta` | 预发布版本，填写日期并链接到对应预发布记录 |
| `history` | 历史版本或源码快照，填写日志日期或对应提交日期，无正式下载入口 |

更新日志按数组顺序显示，首条默认展开。开发记录在前，带日期的记录按日期倒序排列。工具卡可直达 `/tools/<slug>/#changelog` 和对应的英文页面。

工具卡、侧栏、详情页和结构化数据采用列表中第一条 `stable` 记录，没有正式版时采用首条记录。普通工具详情页仅在有正式版时显示下载按钮，否则链接到快速开始。喵星图专用首屏直接链接到所选记录的 `url`。结构化数据始终写入版本号，仅正式版包含 `downloadUrl`。

发版时同步核对快速开始中的包名、安装说明、双语摘要和[项目表](#开源项目)。[版本测试](scripts/toolChanges.test.mjs)与[页面验收](scripts/acceptance.mjs)还会核对版本、日志条数和下载地址。

### 维护喵星图图文导览

[工具资料](src/data/meow.ts)维护双语卡片、操作说明和截图名称。客户端的正式发行与源码进展分列，开发记录中的 `progress` 可补充主分支变更日期、提交范围和双语摘要。安装包和兼容性可对照[公开发行页](https://github.com/QianQianLuLu1/MeowStarMap/releases)、[官网](https://meow.qianqianlulu.cn)与[插件市场](https://plugin.qianqianlulu.cn/)核实。

[插件目录](src/data/meowPlugins.ts)中的 `pluginGroups` 按使用场景分为 5 组。按唯一 ID 统计，共 14 款选装工具，包含 12 款市场插件（含自定义更新源）、独立影像编辑器和需自行构建的 NikkiSync。同一插件的市场版和作者签名包只计一次。增删插件时同步核对双语技术专题、交互示例和页面验收中的插件清单。

更新界面图时在 `screens` 登记双语名称，保存同名 WebP 和 `-720.webp` 预览。客户端截图为 1440 × 900，安装和卸载向导为 980 × 680。示例照片另有 160 和 320 像素的缩略图。执行 `npm run build` 后可用 `node --test --test-name-pattern="喵星图|技术说明|截图" scripts/browser/motion.test.mjs` 检查双语交互、窄屏、键盘和无脚本浏览。后台选稿与下架场景由 `npm run test:integration` 覆盖。

工具封面、截图与游戏画面的授权信息见[素材与署名](#素材与署名)。

</details>

<details>
<summary>友链申请、字段约束与审核</summary>

### 友情链接申请

`/links/` 和 `/en/links/` 展示本站名称、地址、简介、头像及申请表。侧栏和页脚均有入口。页面提示申请人先在自己的网站上添加本站链接。前端校验表单字段，申请由管理后台审核。

- [表单](src/components/FriendLinkApplication.astro)要求提供站点名称（最多 80 个字符）和 HTTP 或 HTTPS 地址（最多 500 个字符）。可选的简介最多 300 个字符，头像地址最多 500 个字符，支持 HTTP、HTTPS 或以单个 `/` 开头的站内路径。表单还包含隐藏的蜜罐字段。
- 提交返回 HTTP 201 后提示等待审核。若请求期间未修改表单，清空已提交的字段，否则保留新草稿。其他响应优先展示后台提供的 `error.message`，缺失或网络错误时显示通用失败提示。
- 审核通过并进入后台友链列表后，待服务端缓存刷新即可在友链页、侧栏与 RSS 中看到更新。

</details>

## 页面结构与主题

首页依次展示品牌首屏、[开源项目](src/components/ProjectShowcase.astro)、最新文章、作品预览、摄影之路和两位维护者的简介。浅色和深色主题共用布局，启用「减少动态效果」时仍保留选中、焦点和文字反馈。

<details>
<summary>首页导航、侧栏、维护者资料与主题</summary>

- 首屏主按钮始终定位到 `#tools`。副按钮定位到 `#latest-posts`，无文章时隐藏。首屏保留五个社交入口。
- 项目封面与标题进入当前语言的详情页，源码和官网分别提供独立外链。[本站仓库](src/data/site.ts)和[作者 GitHub](src/data/social.ts)的链接位于展区底部。首页与关于页的侧栏省去重复工具清单。
- 首页展示最新三篇文章和最多八张作品，无图时省略预览。桌面端在文章右侧显示博主资料，其他信息可展开，移动端默认收起侧栏。侧栏在首页图库渲染前按屏宽排好，避免从灯箱返回时照片位置突变。外部脚本延迟时仍能展开，禁用 JavaScript 时直接展示全部内容。
- [喵星图官网](https://meow.qianqianlulu.cn) 位于工具卡片与关于页。页脚包含友链、RSS、站点地图与 [晋ICP备2025053470号-4](https://beian.miit.gov.cn/)。
- `src/styles/portfolio.css` 提供 air 配色、字体、渐变、圆角、阴影、毛玻璃与响应式断点。`global.css` 把博客原有的表单、Markdown、目录和阅读辅助样式映射到同一套变量。主题沿用 `qianlu.theme` 和 `html.dark`，首帧前应用用户偏好。

[侧栏](src/components/Sidebar.astro)展示当前语言的文章数、不同标签数及分类数。资料卡头像加载失败时显示品牌首字。站点信息按 [site.ts](src/data/site.ts) 中的 `startedAt` 计算上海时区的运行天数，包含建站当天。

[people.ts](src/data/people.ts) 维护姓名、GitHub 头像、角色、双语简介和站外链接。首页卡片使用 `intro`，`/about/` 与 `/en/about/` 的完整介绍使用 `bio`。横幅提供人物卡片锚点，头像加载失败时显示姓名首字。页面的 `AboutPage` 结构化数据引用两位维护者的 `Person` 信息。

[关于页导览](src/components/SiteGuide.astro) 使用当前语言的链接。三个入口按下表展示。

| 入口 | 优先展示 | 没有可用内容时 |
| --- | --- | --- |
| 摄影 | 首张作品作封面，链接到作品集。浏览器加载首图失败时改用主题背景，链接不变 | 服务端未取得有效作品时，使用主题背景，链接到最新摄影文章。没有摄影文章时定位到首页摄影之路（`#journey`） |
| 文章 | 推荐最新的计算机科普文章，显示分类和阅读时长 | 改用最新文章。没有文章时链接到文章列表 |
| 开源工具 | 从 `TOOLS` 读取封面，三张卡分别前往喵星图官网、瞬选灵眸仓库和暖暖诊所详情页 | 「全部工具」始终链接到当前语言的工具列表 |

</details>

<details>
<summary>交互动效、键盘操作与无脚本浏览</summary>

### 交互动效

[动效参数](src/components/portfolio/lib/motion.ts)统一维护时长、缓动和弹簧。基础布局在首帧前注入 `--duration-*` 和 `--motion-*`，脚本通过 `motionMs`、`motionSeconds` 和 `motionDistance` 读取。窄于 768 像素或主要使用粗指针时，时长取 82%，装饰位移取 65%。拖动、锚点和共享元素使用实际坐标。

| 交互 | 桌面时长 |
| --- | --- |
| 按下、退场、悬停 | 90 / 150 / 170 毫秒 |
| 面板开合、跨页共享元素 | 240 / 340 毫秒 |
| 图片细节、首屏编排 | 480 / 600 毫秒 |

- **控件与导航**　[共享样式](src/styles/motion.css)和[按压事件](src/components/portfolio/lib/press.ts)覆盖原生控件、React 组件和动态按钮。整卡的主操作与分类、源码、更新日志等辅助操作各自响应。导航标记按剩余距离调整移动时长，`aria-current` 始终标明真实栏目。换肤期间暂停局部换色，缺少快照支持时同帧应用主题。
- **跨页衔接**　[导航脚本](src/lib/navigation-motion.js)在文档头部运行。支持跨文档 View Transitions 和 Navigation API 时，[转场样式](src/styles/navigation-motion.css)区分栏目、语言、详情往返和照片。入口可以带 `#tools` 等锚点，目标页的普通锚点仍交给浏览器定位。仅支持跨页快照时，普通页面整页淡化，有锚点时直接定位。
- **共享元素**　共享入口最多等 150 毫秒让流式正文到达。慢图只在转场时长内保留旧封面。工具卡与详情页之间有封面衔接时，标题在两端淡出和淡入，避免文字扫过图片。`qianlu.openers` 最多保留八条入口记录，包含历史键、目标路径、入口序号、封面标记与圆角、搜索标记，不记录搜索词。
- **首屏与阅读**　标题周围的取景框收拢一次，读者开始操作时立即结束入场。桌面端优先使用 CSS 滚动时间线，精细指针环境缺少支持时才加载 GSAP 和 ScrollTrigger。背景可手动暂停，页面隐藏、首屏离屏或打开菜单、弹窗时暂停装饰动画。Canvas 光斑停稳后停止请求帧。[滚动入场](src/lib/scrollEntrance.ts)只作用于首次从下缘进入的区块标题和摄影之路图示与配图。点击页内锚点后，滚动结束时只强调最后选中的可见标题。回退保留原生定位，长目录仅滚动自身。
- **面板与列表**　[面板动画](src/lib/panel.ts)使用 Web Animations API，每个元素只保留一个有效过渡。菜单、侧栏和[原生折叠项](src/lib/disclosures.ts)从当前帧反向开合。展开或重排时临时观察子元素的尺寸变化，图片加载或文字换行后重新计算终点。搜索、图库和专题样片共用 FLIP 重排。用 `capturePositions` 记录可见位置，更新 DOM 后调用 `moveRetained` 批量测量和移动保留项。超过半个可视区域的位移改为就地淡入。
- **搜索与表单**　搜索在输入法确认后更新，高亮背景沿用改词前的屏幕位置，退场结果立即退出键盘导航。键盘和点击使用同一结果链接。复制和提交状态预留文字空间，立即更新文字并拦截重复操作。加载图标延迟 `--busy-delay`（150 毫秒）显示，避免短请求闪烁。[表单反馈](src/lib/formFeedback.ts)将错误提示放在对应字段旁，读屏使用固定的状态区。关闭 JavaScript 时，公开表单改为显示使用说明。
- **图片与手势**　图库用 Framer Motion 处理筛选、翻页和拖动回弹。同一帧内失效的缩略图合并重排。搜索和两类图片预览使用原生 `dialog`。手势绑定到固定取景框，等待解码时仍能反向拖动。灯箱序号和地址即时响应，照片、标题及参数在解码后同步切换。大图加载失败时保留同一张照片的可用缩略图并提示。[图片开合](src/components/portfolio/lib/photo-motion.ts)按缩略图实际裁切范围和圆角还原取景，旋转设备时结束旧坐标上的动画。
- **喵星图演示**　[选项切换](src/components/meow/choices.ts)保留原生单选和键盘行为。通过 `data-ms-selector` 和 `aria-controls` 关联局部选项和预览。切换截图、地图点位和剪辑时间时，上一张画面保留到新图就绪，连续改选或关闭外层时清理临时层与监听器。
- **降级**　系统启用“减少动态效果”时，正在进行的交互直接落到目标状态，选中、焦点和文字反馈仍然可见。未加载 JavaScript 时，服务端正文、链接、单选示例与原生折叠菜单仍可操作。

</details>

<details>
<summary>双语路由、站点简介、搜索引擎与订阅</summary>

### 国际化约定

[语言配置](src/i18n/ui.ts)集中维护 `LANGS`、`DEFAULT_LANG`、`HTML_LANG`、`OG_LOCALE`、`LANG_META` 与界面字典。[localizePath](src/i18n/utils.ts) 为非默认语言添加路径前缀。

新增语言涉及以下接入点。

1. 补齐语言名称、翻译字典、[日期和阅读时长规则](src/lib/format.ts)及各个 `Record<Lang, ...>` 数据表。文章 schema 中的语言枚举跟随 `LANGS`。
2. 检查仍显式使用中英文的组件和默认文案，包括首屏的文案类型、独立的 `404.astro` 及布局中的站点说明。若增加从右向左书写的语言，还需适配 `dir` 和页面布局。
3. 添加对应的 RSS 端点，检查 `/llms.txt` 中的页面清单。文章与工具清单已遍历各语言，正文译文按[写文章](#写文章)中的规则提供。

### SEO / GEO 覆盖

- [路由解析](src/lib/routes.ts)处理语言前缀、文章、工具、分类和标签。常规页面 URL 使用尾斜杠，缺失时返回 301。中间件对静态资源与端点跳过该规则，HTML 响应使用 `Cache-Control: public, max-age=0, must-revalidate`。
- 正常页面按站点地址和语言路径生成 canonical。具有对应语言页面时输出 `hreflang`，其中 `x-default` 指向默认语言。分类和标签页不输出语言对应链接，切换语言会转到文章列表。未知路径和缺失的内容返回 HTTP 404，带 `noindex`，省略 canonical 和 `hreflang`。
- [基础布局](src/layouts/BaseLayout.astro)生成 Open Graph、Twitter Card、`WebSite` 和 `Person` 数据。`WebSite` 的简介与页面语言一致。各路由按内容补充 `ProfilePage`、`CollectionPage`、`BlogPosting`、`SoftwareApplication`、`ImageGallery`、`AboutPage` 和 `BreadcrumbList`。
- 分享封面优先使用页面指定的图片。文章没有封面时，先查找 `guideSlugs` 包含该文章的工具，使用其封面。仍无图片时，使用首张作品的 4K 图或可用的 2K 图。没有作品时使用 `/projects/nikki-cover.webp`。
- `/robots.txt` 指向 `/sitemap-index.xml`，由后者引用 `/sitemap-0.xml`。[站点地图](src/lib/sitemap.ts)覆盖所有语言的页面、文章、工具、标签和分类，文章取更新日期或发布日期，分类与标签取组内最新日期。
- `/rss.xml` 和 `/en/rss.xml` 输出对应语言的文章摘要、日期、链接、分类与标签，末尾追加友链条目。[订阅源](src/lib/feed.ts)与网页共用内容缓存。[llms.txt](src/pages/llms.txt.ts) 列出双语站点简介、主要页面、工具、文章与社交链接。修改站点定位时，同步检查首页与文章侧栏的简介、友链页站点描述、RSS 摘要和中英文结构化数据。

</details>

## 持续集成

[CI 工作流](.github/workflows/ci.yml)在推送到 `main`、创建或更新拉取请求以及手动触发时运行。它使用 Node.js 22 和 `npm ci`，依次执行 `check`、`test:unit`、`test:integration` 和 `test:acceptance`。浏览器回归需要单独运行。部署使用独立的工作流。

## 部署

[部署工作流](.github/workflows/deploy-site.yml) 支持手动触发。推送到 `main` 时，只有改动涉及 `src/**`、`public/**`、`astro.config.mjs`、`package*.json`、`deploy/**` 或该工作流本身才会自动部署。

```mermaid
flowchart TD
    Build["构建并校验 SSR 产物"] --> Config{"FTPS 密钥齐全？"}
    Config -->|否| Skip["提示缺少的密钥，跳过部署"]
    Config -->|是| Upload["上传到 ssr/ 并回读校验"]
    Upload --> Probe["检查线上关键路径的 HTTP 状态"]
    Probe -.-> Restart["在服务器上重启 Node 服务"]
    Restart --> Verify["核对新页面与静态资源"]
```

**工作流不会重启 Node 服务。** 上传后即使在线检查通过，也可能是旧进程在响应。更新 SSR 构建或运行时配置后，由服务器上的进程管理器重启服务。生产依赖发生变化时，重启前在部署目录安装依赖。

<details>
<summary>部署密钥、FTPS 上传、回读校验与在线检查</summary>

### 自动构建与上传

当前站点为 `https://www.qianqianlulu.cn`，管理后台为 `https://api.qianqianlulu.cn`。

在 GitHub Actions Secrets 中配置 `FTP_HOST`、`FTP_USER` 和 `FTP_PASSWORD`。可选的 `FTP_PORT` 默认为 `21`，`FTP_REMOTE_DIR` 默认为 `/`。远端路径相对于 FTP 账号可见的目录，需让 `<FTP_REMOTE_DIR>/ssr/` 对应实际的 Node 项目目录。

1. 工作流运行 `npm ci` 和 `npm run build`。两项后台地址在工作流中均指向生产 API。浏览器使用构建时的 `PUBLIC_ADMIN_API_BASE`，服务端运行时的 `ADMIN_API_BASE` 由部署环境提供。
2. 检查构建入口和静态资源，将 `dist/` 的内容、`package.json`、`package-lock.json` 组装到 `deploy-ssr/`，把 [deploy/ssr.env](deploy/ssr.env) 复制为 `.env`。对服务端的 `.js`、`.mjs` 逐个执行 `node --check`。
3. 缺少任一必需密钥时，工作流仍完成构建和语法检查，在摘要中列出缺项，跳过上传、回读和线上检查。可在 Actions 日志中查看结果，工作流不发布可下载的构建包。
4. 配置齐全时，`lftp` 通过显式 TLS 执行 `mirror -R --verbose`。需传输的文件整份上传，不启用断点续传或远端删除。随后单独上传 `.env` 和两份 npm 清单。当前工作流关闭了服务器证书校验，连接加密但无法验证服务器身份。
5. 回读 `server/`，逐字节比对本次构建的服务端文件和三份配置文件，并再次检查回读脚本的语法。上传及回读连接各最多尝试 5 轮。静态资源不在逐文件回读范围内。
6. 工作流检查 `/`、`/en/`、`/links/`、`/gallery/`、`/sitemap-index.xml`、`/rss.xml`、`/llms.txt`、`/robots.txt` 是否返回 HTTP 200。此时旧进程仍可能在提供服务，重启后还需确认新版本已加载。

</details>

<details>
<summary>服务器目录、生产依赖与 Node 进程</summary>

### 运行 Node 服务

部署目录中应直接包含 `client/`、`server/`、`package.json`、`package-lock.json` 和 `.env`。首次部署或依赖有变动时，在该目录安装生产依赖。按锁文件安装即可，`sharp` 作为可选间接依赖解析。

```sh
cd /www/wwwroot/www.qianqianlulu.cn/ssr
npm ci --omit=dev --no-audit --no-fund
npm start
```

上面的 `npm start` 用于前台启动，实际执行 `node --env-file-if-exists=.env ./server/entry.mjs`。长期运行时可选择宝塔 Node 项目、PM2 或其他进程管理器。由同一个管理器维护该端口的服务，避免重复启动。

- **宝塔 Node 项目**可将项目目录设为上例的 `ssr/`，选择符合要求的 Node 版本，以 `npm start` 启动。按当前配置监听 `127.0.0.1:4329`，面板端口与反向代理保持一致。
- **PM2 等管理器**使用相同工作目录和启动命令。若直接运行 `server/entry.mjs`，需传入 Node 的 `--env-file-if-exists=.env` 参数或由管理器注入环境变量。多个进程各自维护缓存。
- **更新服务**时，上传会覆盖 `ssr/.env`，保留原有 `node_modules/` 和未被覆盖的旧文件。长期配置可改用管理器环境变量或修改仓库的 `deploy/ssr.env`。依赖变化时先重新安装，再由管理器重启服务。

</details>

<details>
<summary>Nginx 反向代理与静态资源缓存</summary>

### Nginx 反向代理

以下片段适合放入已有的 HTTPS `server` 块。按实际目录和监听端口调整，合并已有的同名 `location`。保留站点证书、ACME 校验路径及现有的 HTTP 到 HTTPS、非 www 到 www 跳转规则。

```nginx
location ^~ /_astro/ {
    root /www/wwwroot/www.qianqianlulu.cn/ssr/client;
    try_files $uri =404;
    add_header Cache-Control "public, max-age=31536000, immutable";
}

location ^~ /projects/ {
    root /www/wwwroot/www.qianqianlulu.cn/ssr/client;
    try_files $uri =404;
    add_header Cache-Control "public, max-age=0, must-revalidate";
}

location / {
    proxy_pass http://127.0.0.1:4329;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

也可让 Node 直接提供 `client/` 下的资源。当前适配器对 `/_astro/` 资源设置一年不可变缓存，对 `/projects/` 使用 `max-age=0`。工具封面使用固定文件名，上面的 Nginx 示例要求重新验证这些文件，以便同名替换后能看到新图。

</details>

<details>
<summary>上线核对与域名变更</summary>

### 上线核对与域名变更

- 重启后核对首页和英文页的实际内容，检查 `/about` 是否 301 跳转到 `/about/`、`/missing/` 是否返回 404，以及 `/sitemap-0.xml` 和静态资源是否可用。
- 站点更换域名时，检查 `astro.config.mjs` 的 `site`、`src/data/site.ts` 的 `SITE.url`、基础布局等处的备用地址、部署工作流的在线检查地址和反向代理。同步更新 README 中的绝对地址、集成与验收测试中的预期地址以及搜索平台提交的站点地图。
- 后台更换域名时，检查部署工作流与 [deploy/ssr.env](deploy/ssr.env) 的 `ADMIN_API_BASE`、`PUBLIC_ADMIN_API_BASE`，以及进程管理器注入的变量。重新构建、部署和重启后，分别验证服务端数据读取与浏览器公开接口。

</details>

## 素材与署名

- **视觉组件**　组件与样式复用自 [Xianlu-s-Personal-Webpage 的 qianlu-portfolio](https://github.com/QianQianLuLu1/Xianlu-s-Personal-Webpage/tree/cf48d1b/qianlu-portfolio)，保留 [MIT 授权与版权声明](LICENSE-Xianlu-s-Personal-Webpage)。[组件](src/components/portfolio/)随本仓库提供，构建无需额外检出参考项目。导航、工具卡片和详情模板由 Astro 渲染。
- **暖暖诊所**　封面来自 [v0.6.1 画质模拟报告](https://github.com/QianQianLuLu1/infinity-nikki-doctor/blob/v0.6.1/evidence/quality-review/quality-balanced.html) 的普通模式画面，保留了模拟数据标识及 [MIT 许可](public/projects/nikki-doctor-LICENSE.txt)。详情页三条曲线使用 [v0.11.0 丢包模拟报告](https://github.com/QianQianLuLu1/infinity-nikki-doctor/blob/v0.11.0/evidence/quality-review/packet-loss.html) 中故障前 30 秒的 16 组读数。
- **瞬选灵眸**　头像裁切预览复用喵星图示例图库中的两张样片，浏览器只切换示例画面。
- **喵星图**　[预览素材](public/projects/meowstarmap/)和[封面](public/projects/nikki-cover.webp)取自项目方提供的《喵星图-独立版.html》中的 3.0.1 预览界面、图标和示例图库。原文档和脚本不随站点发布。《无限暖暖》游戏画面版权归叠纸游戏等相应权利人所有。工具页按显示尺寸加载 WebP，放大时使用大图。材质预览、导出命名和插件使用场景是站内示例，不读写访客的图库。
