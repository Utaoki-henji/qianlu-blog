# 纤璐不会玩摄影 · 个人主页

基于 Astro 的 SSR 个人主页与博客，保留 Hexo 博客式的内容组织（文章列表、分类、标签、目录、侧栏），同时针对 SEO 与 GEO（生成式引擎优化）设计。支持简体中文与英文，中文为默认语言（根路径），英文挂在 `/en/` 下。

## 技术栈

- Astro 7（`output: 'server'`、`@astrojs/node` standalone、Content Collections、`.astro` 页面）
- React 19（仅作品集灯箱 `GalleryGrid.tsx` 为岛屿，`client:load`）
- Tailwind CSS 4（`@tailwindcss/vite`，语义令牌 + 日间/夜间主题）
- `@astrojs/rss`、`marked`（动态 sitemap 端点自实现）
- 喵星图管理后台（`MeowStarMap-Admin`）提供文章、友链与友链申请、作品集相册、留言与访问统计接口

## 管理后台接入

环境变量（见 `.env.example`，本地默认指向 `http://127.0.0.1:8787`）：

| 变量 | 作用 |
| --- | --- |
| `ADMIN_API_BASE` | 运行时拉取文章、友链、作品集照片与站点访问统计；不设或失败时文章回退本地中文 Markdown、友链与照片为空、访问统计降级隐藏（优先 `process.env`，兼容 `import.meta.env`） |
| `PUBLIC_ADMIN_API_BASE` | 构建期注入浏览器端调用留言、访问统计与友链申请公开接口的地址 |
| `SITE_DATA_CACHE_TTL_SECONDS` | SSR 运行时数据内存缓存 TTL（秒），默认 60，设为 0 可关闭缓存 |

- **服务端渲染数据层**：每次 SSR 请求由 `src/lib/content.ts` 并行从 `/api/site/posts`（只返回后台维护的中文源文章）、`/api/site/friends`、`/api/site/photos`（只返回启用的作品集照片）与 `/api/site/stats`（访问统计汇总 `{ totalViews, todayViews, asOf }`）拉取数据（Markdown 由 `marked` 渲染，自动生成目录锚点）；运行时内存缓存按 TTL（默认 60s）复用并合并并发请求。后台可达但返回 200 空列表时以后台为准；未配置或请求失败时文章回退到 `src/content/posts/` 本地中文 Markdown，友链与照片为空、站点统计为 `null` 并 warn，不阻塞渲染。非中文语言的译文覆盖始终取自仓库内本地 Markdown，缺失时回退中文源。后台发布内容后 TTL 内自动生效，无需重新构建。
- **侧栏资料卡**：侧栏 `src/components/Sidebar.astro` 顶部为 Hexo/Butterfly 风格资料卡——居中圆形 GitHub 头像（`SITE.avatar` = `https://github.com/QianQianLuLu1.png?size=240`，`loading="lazy" decoding="async" referrerpolicy="no-referrer"`，加载失败 `onerror` 移除后露出底层的品牌首字头像）、品牌名 `SITE.brand`、标语 `sidebar.tagline`，以及居中的三列统计：文章（当前语言文章数）/ 标签（唯一标签数）/ 分类（唯一分类数），文案在中英文 `sidebar.statsPosts/statsTags/statsCategories`；旧 `aboutText` 段落与社交小标签行已从该卡片移除（文章页右侧「关于本站」卡片仍使用 `aboutText`，Hero 社交入口与关于页社交链接盒保留）。
- **站点信息卡片**：侧栏 `src/components/Sidebar.astro` 末尾展示站点信息——已运行天数（按 `src/data/site.ts` 的 `startedAt` 到当前 Asia/Shanghai 日历日、含建站当天，纯函数 `src/lib/siteInfo.ts`）、当前语言文章数，以及运行期 `getSiteStats()` 取到的总访问量/今日访问量；`stats` 为 `null`（未配置后台、接口失败或字段非数字）时只隐藏访问量行，仍展示运行天数与文章数。中英文文案在 `src/i18n/ui.ts` 的 `sidebar.siteInfo`。
- **路由与规范化**：`[...slug].astro` 按 `Astro.params.slug` 解析语言、页面类型、文章/工具/标签/分类（中文标签/分类会 `decodeURIComponent`）；未知路径或不存在的文章/工具返回 HTTP 404 并渲染 404 页（`noindex`，不输出 canonical/hreflang）。无尾斜杠的页面 URL 通过 `src/middleware.ts` 301 到带尾斜杠规范 URL，静态资源与端点不重定向。
- **运行时动态**：页面加载时 `POST /api/site/views` 记一次访问（同会话同路径去重），并把该路径累计阅读量回填到文章头部的 `data-page-views`；文章底部与 `/guestbook/` 留言板通过 `/api/site/comments` 读取已审留言、`POST` 提交留言（蜜罐 + 待审核）。留言审核在管理后台「个人主页 → 留言管理」完成。
- 首页全屏 Hero：100svh 通栏（纯 CSS/SVG，不依赖图片），日间/夜间两套主题由 `<html class="dark">` 即时切换：日间为晴空蓝→粉→暖金/奶油渐变的明媚壁纸风格，配暖阳光晕、蓬松白云、粉彩山丘波浪与光斑粒子，标题/正文/社交图标/按钮/滚动提示/透明 Header（`data-overlay-theme="light"`）切换为高对比深色；夜间 `.dark` 保留并强化暮色紫粉天空、星月、云层、波浪与法阵光环，Header 切回白色叠加（文章/关于页等深色横幅 Header 仍为 `data-overlay-theme="dark"`，不受首页主题影响）。Hero 动效层：多层漂移云带（`.hero-cloud-band-a/b` 不同速度与方向 + 云 SVG 轻摆）、极光/光束扫过（日间线性扫光、夜间 conic 旋转）、呼吸光晕、上升/漂浮粒子星屑（18 个 `.hero-particle`，不同大小/延迟/时长/飘移）、增强闪烁星点、HUD 三环（`.hero-ring-a/b/c` 更快旋转 + 虚线弧/外圈轨道点）、底部持续流动波浪；`BaseLayout.astro` 全局指针脚本同时驱动 Hero 各层轻微指针视差（`data-hero-layer` + `data-depth` → CSS `translate` 变量 `--hero-tx/--hero-ty`，rAF 节流、离开窗口/失焦/隐藏复位，与卡片翘动共用单一监听互不冲突）；`prefers-reduced-motion: reduce` 下停止全部 Hero 动画并禁用视差。居中站名/标语 + 底部下滑提示；首页标语直接使用 `src/i18n/ui.ts` 的中英文默认值，友链展示在侧栏。两行标语由 `src/components/HeroTaglines.astro` 做循环打字机动画（先主标语后副标语逐字打出，带闪烁光标；打完停留约 3 秒后从末行回删，再从头重新播放，页面隐藏时暂停），`prefers-reduced-motion: reduce` 时直接显示全文；HTML 初始包含完整文本，无 JS 或爬虫也能读到全文，屏幕阅读器读取 `sr-only` 完整文本。Hero 底部两个站外入口按钮（新标签页打开、`rel="noopener noreferrer"`）：主按钮「喵星图官网」→ `https://meow.qianqianlulu.cn`，次按钮「瞬选灵眸仓库」→ `https://github.com/QianQianLuLu1/FlashGaze`；按钮上方还有一行纯图标社交入口（复用 `src/data/social.ts` 的抖音、哔哩哔哩、小红书、QQ、GitHub，图标内联自 `src/components/SocialIcon.astro` 的 Simple Icons CC0 路径，不显示可见文字，可访问名与悬停提示由 `aria-label`/`title` 取 `ui[lang].social`）。全站页脚（`src/components/Footer.astro`）展示 ICP 备案号 `晋ICP备2025053470号-4`（链接 `https://beian.miit.gov.cn/`，中英文页面均显示，法定信息不翻译）。
- 未配置 `ADMIN_API_BASE` 或后台请求失败时站点仍可用：文章回退本地中文 Markdown、友链与作品集照片为空、站点信息卡片隐藏访问量、留言显示空状态。后台可达但返回 200 空列表时以后台为准（文章列表为空，不回退本地；照片为空时作品集显示空态；统计为 0 时显示 0），接口失败不阻塞页面。

## 常用命令

```bash
npm install
npm run dev      # 本地开发 http://localhost:4321
npm run build    # 构建 SSR 产物到 dist/（dist/client 静态资源 + dist/server/entry.mjs）
npm run preview  # 本地预览
npm run check    # astro check（类型检查）
npm run test:unit        # 内容层纯函数单测（Node 内置测试）
npm run test:integration # 本地假后台 + astro build 端到端内容源集成测试
npm run test:acceptance  # 构建后运行验收断言（默认标语、已移除接口不回流）
```

## 持续集成

`.github/workflows/ci.yml` 在 push 到 `main`、pull request 与手动触发时运行（Node 22，`npm ci`），依次执行 `npm run check`、`npm run test:unit`、`npm run test:integration`、`npm run test:acceptance`（内部执行 `astro build` 并启动 SSR 产物验证）。CI 不配置后台地址，集成/验收测试使用本地中文 Markdown 回退；集成测试只监听本机随机端口，不依赖外网。

## 部署

站点以 SSR 运行：`astro.config.mjs` 使用 `output: 'server'` + `@astrojs/node`（standalone），构建产物为 `dist/client`（静态资源）与 `dist/server/entry.mjs`（Node 服务入口），由常驻 Node 进程输出完整 HTML，Nginx 反代到该进程。

### 自动构建与上传

`.github/workflows/deploy-site.yml` 在 push 到 `main` 且改动 `src/**`、`public/**`、`astro.config.mjs`、`package*.json` 或该工作流文件时运行，也支持手动 `workflow_dispatch`。

- **必需 Secrets**：`FTP_HOST`、`FTP_USER`、`FTP_PASSWORD`；可选 `FTP_PORT`（默认 `21`）、`FTP_REMOTE_DIR`（默认 `/`）。FTP 账号需 chroot 到 `www.qianqianlulu.cn` 站点根目录，根目录即 FTP 根。
- **构建参数**：`npm ci && npm run build`，构建 env：`ADMIN_API_BASE=https://api.qianqianlulu.cn`、`PUBLIC_ADMIN_API_BASE=https://api.qianqianlulu.cn`（`PUBLIC_*` 构建期注入浏览器端公开接口地址；`ADMIN_*` 同时作为运行时默认值）。
- **上传规则**：构建后先组装 `deploy-ssr/`（`dist` 内容即 `client/`、`server/`，加上 `package.json`、`package-lock.json`，并把 `deploy/ssr.env` 复制为 `.env`），使用 `lftp` 显式 TLS（自签名证书不校验）同步到 `<FTP_REMOTE_DIR>/ssr/`（入口为 `<站点根>/ssr/server/entry.mjs`）。`mirror -R --continue --verbose` 只作用于 `ssr/` 子目录且**不使用 `--delete`**（只增量覆盖本次构建文件）：站点根其它文件（`.user.ini`、`.well-known`、`.htaccess` 等）、服务器上已安装的 `ssr/node_modules` 以及宝塔自定义文件都不会被触碰；旧哈希文件不会自动清理（体积很小，按需在宝塔文件管理里手动清理）。失败最多重试 5 次。
- **线上校验**：上传后检查 `/`、`/en/`、`/links/`、`/gallery/`、`/sitemap-index.xml`、`/rss.xml`、`/llms.txt`、`/robots.txt` 返回 200。
- **缺少 Secrets 时**：仍然完成构建，但跳过上传与线上校验，输出 warning 并写入 step summary，工作流不会误报部署成功。
- **部署后**：工作流只上传构建产物与 package 文件，需在宝塔面板的 Node 项目里点「重启」才会加载新产物；若 `package.json` / `package-lock.json` 有变化，先在面板重新「安装依赖」再重启。

### 服务器配置（宝塔面板，推荐）

SSR 产物并不打包所有生产依赖，服务器需要 Node >= 22.23.4 并在面板里安装生产依赖（`astro`、`react`、`marked`、`sharp` 等由 `package.json` 的 `dependencies` 提供，`devDependencies` 不需要）。**不要用命令行裸起 pm2/Node 常驻进程**，统一交给宝塔「Node 项目」托管，避免宝塔无法接管。

1. **安装 Node 22**：宝塔面板 → 网站 → Node项目 → Node 版本管理器，安装 22（≥22.23.4）；或软件商店安装 Node 版本管理器后添加。
2. **添加 Node 项目**：宝塔面板 → 网站 → Node项目 → 添加 Node 项目，填写：
   - 项目目录：`/www/wwwroot/www.qianqianlulu.cn/ssr`（部署工作流上传的位置，内含 `client/`、`server/`、`package.json`、`package-lock.json`）
   - Node 版本：22（≥22.23.4）
   - 端口：`4329`
   - 启动选项：`npm start`（`package.json` 的 `start` 脚本为 `node --env-file-if-exists=.env ./server/entry.mjs`，会自动加载项目目录下的 `.env`；也可选自定义命令 `npm start`）
   - 运行用户：`www`（与宝塔其它站点一致）
   - 环境变量：**面板里不需要填**，运行参数写在部署目录的 `.env` 配置文件里（`deploy/ssr.env` 会随部署复制为 `ssr/.env`：`NODE_ENV=production`、`HOST=127.0.0.1`、`PORT=4329`、`ADMIN_API_BASE` / `PUBLIC_ADMIN_API_BASE=https://api.qianqianlulu.cn`、`SITE_DATA_CACHE_TTL_SECONDS=60`）。要改端口/缓存可直接在宝塔文件管理里编辑 `ssr/.env`（改 `PORT` 时同步改面板项目端口），要长期生效则改仓库 `deploy/ssr.env`。包管理器选 `npm`，不要勾选「不安装 node_module」，让它安装依赖（或在项目列表点「安装依赖」，装在 `ssr/node_modules`）。
   - 绑定域名：创建时可先留空（`www.qianqianlulu.cn` 仍由旧静态站点占用，避免同域名冲突或误删旧站点目录）；Node 项目启动正常后，按下面第 4 步用 Nginx 反代/域名切换接管。
3. **单一实例**：`SITE_DATA_CACHE_TTL_SECONDS` 是进程内内存缓存 TTL（默认 60 秒），保持项目 1 个进程即可；多实例时各进程缓存独立。不要在命令行再手动起同名进程。
4. **Nginx 配置**：使用宝塔 Node 项目绑定域名后，把下面 server 段粘到该项目的「配置文件」（或对应站点「配置文件」）里，保留面板已有的 `ssl_certificate` / `ssl_certificate_key` 行（证书可在面板 SSL 页申请后重新应用）：
   - 保留宝塔 `.well-known`（ACME 校验）、http→https、非 www→www 301、gzip/可选 brotli、反代到 `127.0.0.1:4329`、`/_astro/` 与 `/projects/` 静态长缓存。
   - 同域名冲突：宝塔中同一个域名只能由一个站点/Node 项目接管。切换前旧静态站点仍正常服务；切换时把旧静态站点的 `www.qianqianlulu.cn` 配置停用/改名备份（不要删除站点根目录，便于回退），由 Node 项目接管该域名。回退时恢复旧站点配置并停止 Node 项目即可。
   - 旧静态站点的 `index.html`、`_astro/`、`/photos/` 在 SSR 生效前不要提前删除，确认新站正常后可按需归档/清理（不要删除 `.well-known`、`.user.ini` 等服务器自有文件）。
5. **部署后更新**：每次工作流上传完成后，在宝塔 Node 项目里点「重启」；`package.json` / `package-lock.json` 变化时，先在面板点「安装依赖」，再「重启」。工作流同步不使用 `--delete`，不会清理 `ssr/node_modules` 或服务器上的其它文件（旧构建文件会保留，按需在宝塔文件管理里手动清理）。

首次上线顺序：运行部署工作流上传 `ssr/`（含 `.env`）→ 宝塔添加 Node 项目并安装依赖 → 启动 Node 项目 → 按下面配置 Nginx 并切换域名 → 验证 `/` 200、`/about` 301 到 `/about/`、`/missing/` 404、`/en/` 与 `/sitemap-0.xml` 200。

Nginx 反代示例（可直接替换宝塔站点「配置文件」中的对应 server 段；保留/补全 `ssl_certificate` 与 `ssl_certificate_key`）：

```nginx
# http -> https://www
server {
  listen 80;
  listen [::]:80;
  server_name qianqianlulu.cn www.qianqianlulu.cn;
  return 301 https://www.qianqianlulu.cn$request_uri;
}

# https 非 www -> https://www
server {
  listen 443 ssl;
  listen [::]:443 ssl;
  http2 on;  # Nginx >= 1.25 写法；旧版本改为 listen 443 ssl http2;
  server_name qianqianlulu.cn;
  # ssl_certificate ...; ssl_certificate_key ...;
  return 301 https://www.qianqianlulu.cn$request_uri;
}

server {
  listen 443 ssl;
  listen [::]:443 ssl;
  http2 on;  # Nginx >= 1.25 写法；旧版本改为 listen 443 ssl http2;
  server_name www.qianqianlulu.cn;
  # ssl_certificate ...; ssl_certificate_key ...;

  root /www/wwwroot/www.qianqianlulu.cn;

  gzip on;
  gzip_comp_level 5;
  gzip_min_length 1024;
  gzip_types text/plain text/css application/javascript application/json application/xml image/svg+xml;
  gzip_vary on;
  # 如已安装 Brotli 模块可再启用：
  # brotli on;
  # brotli_comp_level 5;
  # brotli_types text/plain text/css application/javascript application/json application/xml image/svg+xml;

  location ^~ /.well-known/ {
    try_files $uri =404;
  }

  # 静态资源由 Nginx 直接读取 ssr/client，并统一设置长缓存（哈希资源 / _astro 与项目图片 /projects）
  location ~* ^/(?:_astro|projects)/ {
    root /www/wwwroot/www.qianqianlulu.cn/ssr/client;
    add_header Cache-Control "public, max-age=31536000, immutable" always;
    try_files $uri =404;
  }

  location / {
    proxy_pass http://127.0.0.1:4329;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Node 进程自身也会托管 `ssr/client` 静态资源，并对哈希目录 `/_astro/*` 设置 `Cache-Control: public, max-age=31536000, immutable`；Node 静态直出 `/projects/*` 时响应头是 `public, max-age=0`，因此 `/projects/*` 的 immutable 缓存由上面的 Nginx 静态资源 location 负责（该 location 同时直接托管 `/_astro/*`）。中间件只处理 SSR 响应：HTML 设置为 `Cache-Control: public, max-age=0, must-revalidate`。切换 SSR 后，站点根下旧静态文件（旧 `index.html`、旧 `_astro/`、旧 `/photos/` 等）不再被反代访问，确认 SSR 正常后可按需归档/清理（不要删除 `.well-known`、`.user.ini` 等服务器自有文件）。

### 不用宝塔时的备选

非宝塔环境可自行用命令行或 pm2 托管（`ssr/` 目录下不要放配置文件，工作流同步会清理非构建文件）：

```bash
cd /www/wwwroot/www.qianqianlulu.cn/ssr
npm ci --omit=dev --no-audit --no-fund
ADMIN_API_BASE=https://api.qianqianlulu.cn PUBLIC_ADMIN_API_BASE=https://api.qianqianlulu.cn SITE_DATA_CACHE_TTL_SECONDS=60 HOST=127.0.0.1 PORT=4329 npm start
```

用 pm2 时 `cwd` 设为 `ssr/`、`script` 为 `server/entry.mjs`、`instances: 1`，配置文件放在 `ssr/` 之外；部署上传后 `pm2 restart`，依赖变化时先重新 `npm ci`。已使用宝塔 Node 项目时不要再用 pm2 另起同名进程。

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
│   ├── journey.ts   # 摄影之路四阶段（关于页已不渲染，数据暂保留）
│   ├── people.ts    # 关于页双人开发者资料（纤璐不会玩摄影 / 本兮味的紫诏）
│   ├── social.ts    # 社交平台链接
│   └── site.ts      # 站点名、作者、占位域名、建站日期 startedAt
├── i18n/
│   ├── ui.ts        # 中英文界面文案字典
│   └── utils.ts     # 语言路径映射 localizePath
├── layouts/BaseLayout.astro   # head meta / hreflang / OG / JSON-LD / 主题脚本 / 访问统计
├── middleware.ts    # 尾斜杠 301 规范化、HTML 缓存头
├── components/      # Header、Footer、Sidebar、PostCard、ToolCard、Breadcrumbs、Comments、FriendLinkApplication、HeroTaglines、SocialIcon、NotFoundContent、GalleryGrid
├── lib/             # 日期格式、阅读时长、RSS、动态 sitemap；content.ts 后台内容层（文章/友链/照片/站点统计，运行时 TTL 缓存）、siteInfo.ts 运行天数、runtimeEnv.ts、routes.ts 路由解析、photoTypes.ts 相册类型、posts/ 文章来源策略、api.ts 公开接口地址
├── pages/
│   ├── [...slug].astro     # SSR 全部内容路由（首页/文章/图库/工具/关于/留言/友链申请/标签/分类，中英文通配）
│   ├── sitemap-index.xml.ts / sitemap-0.xml.ts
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
draft: false          # 可选，true 不参与路由/列表
---
```

- 文章 URL 取 `translationKey`，与文件名无关；每个 `LANGS` 语言都会生成 `/posts/<slug>/` 与 `/en/posts/<slug>/` 等路由。
- 非中文语言的译文覆盖用同 `translationKey` + 目标 `lang` 的本地 Markdown，覆盖 `title` / `description` / `body` / `category` / `tags` / `cover`；发布日期沿用中文源，保证各语言列表与上一篇/下一篇顺序一致。
- 没有译文覆盖时，该语言页面照常生成，标题、摘要、正文、分类、标签回退中文源，界面文案仍用对应语言语言包。
- 分类页、标签页按各语言实际展示的文章动态提供（中文 `/categories/xxx/`、`/tags/xxx/`，英文在 `/en/` 下）；不存在的分类/标签返回 404。
- 文章详情自动生成目录、上一篇/下一篇、阅读时长、BlogPosting 与 BreadcrumbList 结构化数据；评论目标仍是 `post:<translationKey>`；Markdown 正文与目录按 reimu 风格渲染（见「Markdown 渲染与文章目录」）。

## 关于页

`/about/` 与 `/en/about/` 展示两位共同维护者：资料集中在 `src/data/people.ts`（姓名、GitHub 头像、角色、中英文简介与站外链接），页面在 `[...slug].astro` 的 `about` 分支渲染。

- 顶部复用文章详情页的通栏 `post-banner` 横幅（`data-about-hero`：`.post-banner-sky` 暮色天空、4 个 `.post-cloud` 云团、`.hero-star` 星星与 `.post-banner-wave` 底部波浪，无封面图；BaseLayout 对关于页开启 `wide` 与 Header `overlay`）。横幅内容区直接以白色 `.post-banner-title` 大标题「关于 / About」开头（无品牌胶囊标签），下接 `.post-banner-desc` lead 与两位人物头像/名字/角色胶囊锚点（点击跳到下方 `#person-*` 人物卡）；横幅下方恢复 `max-w-6xl` 正常宽度容器，`Breadcrumbs` 与文章页一致放在横幅下方，随后进入 `items-start` 两栏布局（左主栏 + 右侧 `Sidebar`），分区块以 `data-about-*` 标记。
- 「我们是谁 / Who we are」为响应式双列 Bento 资料卡（`data-about-who`，卡片带各自强调色与顶部渐变条）：纤璐不会玩摄影（开发者 · 摄影创作者 / Developer · Photographer，GitHub `QianQianLuLu1`）与本兮味的紫诏（开发者 · 喵星图 3.0 插件化架构设计者，GitHub `Utaoki-henji`、个人站 `https://www.utaoki.online`；简介含兮饭、弘建通前架构师与多个线上项目大规模重构、国家美术学院与厦门某大宗商品贸易公司客串 AI 讲师、CSDN 摆烂博主、喵星图 3.0 插件化架构设计者并与纤璐共同维护喵星图生态、无限暖暖/星际战甲/永劫无间玩家），每人含圆形 GitHub 头像（`people.ts` 的 `avatar` 字段：`https://github.com/QianQianLuLu1.png?size=200` / `https://github.com/Utaoki-henji.png?size=200`，`loading="lazy" decoding="async" referrerpolicy="no-referrer"`，加载失败 `onerror` 移除后露出姓名首字）、名字、角色 pill、简介与按钮式站外链接（`target="_blank" rel="noopener noreferrer"`）。
- 「在做的事」标签区与「全网同名：纤璐不会玩摄影」社交链接盒（改用 `SocialIcon` 图标卡片，中英文文案不变）并排成 Bento 行；下方「项目与生态」区块（`data-about-projects`）提供喵星图官网 `https://meow.qianqianlulu.cn` 与瞬选灵眸仓库 `https://github.com/QianQianLuLu1/FlashGaze` 入口。关于页不再渲染「摄影之路」区块（`src/data/journey.ts` 数据暂保留，`about.journeyTitle/journeyLead` 文案已移除）。
- 页面 title/description 与 JSON-LD 体现两位开发者：`AboutPage` 的 `mainEntity` 引用两位 `Person`（纤璐 `/#person` 与本兮味的紫诏 `/#person-henji`，`alternateName` 为 `Utaoki-henji`），两人的 `jobTitle` 随语言切换（纤璐为「开发者 · 摄影创作者 / Developer · Photographer」），本兮味的紫诏附 GitHub 与个人站 `sameAs`。
- 关于页专属样式集中在 `src/styles/global.css` 的「关于页」段落（`.about-banner-person`、`.about-section-heading`、`.about-person-card`、`.about-social-link`、`.about-project-card` 等；顶部背景/云/星/波浪直接复用 `.post-banner*` 现成样式与媒体查询），使用主题 CSS 变量与 `color-mix`，适配亮/暗主题与 `prefers-reduced-motion`；不引入新依赖或外部图片，无 JS 也能完整阅读。

## 作品集照片

作品集照片由管理后台「个人主页 → 相册管理」托管，仓库不再保存 `public/photos` 与 `src/data/photos.json`，站点只保存数据的展示逻辑。

- 运行期（带 TTL 缓存）`getPhotos()` 调用 `${ADMIN_API_BASE}/api/site/photos`，拿到启用照片后写入首页预览（前 8 张）、`/gallery/` 作品集灯箱以及默认 `og:image`（首张照片 4k `src`，没有照片时回退 `/projects/nikki-cover.webp`）。
- 照片结构为 `Photo { id, title, width, height, sortOrder, sizes }`，`sizes['2k']` / `sizes['4k']` 均包含 `sources`（如 `image/avif`、`image/webp` 的后端绝对 URL 数组）、`src` 回退图与 `pixelWidth`；`GalleryGrid.tsx` 与首页 `<picture>` 按 `sources` 顺序渲染，`<img src>` 指向 `src`，新照片只有 webp 一个 source 时同样正常展示。
- 未配置 `ADMIN_API_BASE`、接口不可达、非 2xx 或返回空列表时照片为空数组：作品集与首页显示空态，页面正常渲染。
- 迁移上线顺序：**先部署新版后端并执行后端 `photos:import`** 把旧照片导入 `SITE_UPLOAD_DIR` 与 `site_photos`，**再发布新版 SSR 站点**（上传 `ssr/` 并切换 Nginx 反代）；旧静态 `/photos` 在 SSR 生效前不要提前删除，确认新站图库正常后再清理。

## 友情链接申请

前台入口为 `/links/` 与 `/en/links/`（`[...slug].astro` 的 `links` 分支，表单纯前端组件 `src/components/FriendLinkApplication.astro`），主页侧栏友链卡片与页脚始终提供入口，即使当前没有友链也能发现。

- 页面展示本站友链信息（`SITE.brand`、`SITE.url`、按语言维护的描述、`/favicon.svg` 头像）与申请要求：对方需先在贵站挂上指向 `https://www.qianqianlulu.cn/` 的友链，提交时服务端会抓取贵站页面自动检测。
- 申请表单字段：站点名称（必填，≤80）、站点地址（必填，`http(s)://`）、站点描述（可选，≤300）、头像地址（可选，`http(s)://` 或站内 `/…` 路径，≤500），以及隐藏蜜罐字段。
- 浏览器直接请求 `${PUBLIC_ADMIN_API_BASE}/api/site/friend-applications`：成功后提示「申请已提交，等待审核」并清空表单；失败直接展示后端 `error.message`（未检测到友链、站点不可达、重复申请、限流等）。
- 当前友链来自运行期 `getFriendLinks()`（`GET /api/site/friends`，带 TTL 缓存）；审核通过后由管理后台写入友链列表，TTL 内自动展示在本页、侧栏与 RSS 的「友情链接」条目，无需重建。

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
  5. 目前 RSS 路由 `/rss.xml`、`/en/rss.xml` 仍是独立端点文件（SSR 下运行时生成），新增语言需补对应 `src/pages/<lang>/rss.xml.ts`（或后续改为按 `LANGS` 生成的动态端点）。
- 文章正文采用「单一源语言 + 缺失回退」：中文是唯一源文章（后台只管中文），非中文优先用本地译文覆盖，缺失回退中文源，但该语言 URL、界面语言包、RSS、hreflang 照常生成。内容层拆为来源策略（后台 API / 本地 Markdown / 回退组合）、译文覆盖提供器与语言视图合成纯函数（`src/lib/posts/`）。
- 有对应翻译的页面自动输出 `hreflang`（遍历 `LANGS` 生成 `HTML_LANG`，`x-default` 指向 `DEFAULT_LANG`）；分类/标签页跨语言不存在一一对应，语言切换回文章列表。
- `llms.txt` 的页面清单是人工维护的双语参考文本，新增语言时按需补充；工具与文章列表已按 `LANGS` 自动生成。
- 如有 RTL 语言需补 `dir` 处理（当前布局未含 RTL 适配）。

## SEO / GEO 覆盖

- 服务端渲染输出完整 HTML（正文不依赖客户端 JS 拉取），每页独立 `<title>`、`description`、`canonical`、OG / Twitter Card、`hreflang`
- canonical 统一由 `Astro.site` + `localizePath` 生成绝对 `https://www.qianqianlulu.cn` URL；页面 URL 统一带尾斜杠，无尾斜杠页面 301 到规范 URL（静态资源与端点不重定向）；未知路径/不存在的文章或工具返回 HTTP 404 并渲染 404 页（`noindex`，不输出 canonical/hreflang）
- 动态生成 `/sitemap-index.xml` + `/sitemap-0.xml`：覆盖全部语言页面、文章（`lastmod` 取 `updatedDate ?? pubDate`）、工具（`updatedAt`）、标签/分类（取组内最新文章日期），中文 URL 正确编码；`robots.txt` 指向 `/sitemap-index.xml`；RSS（中英文）与 `/llms.txt` 运行时生成。RSS 每条文章只包含标题、摘要、发布日期、链接与分类/标签（不放正文全文，不输出 `content:encoded`），并在末尾追加一条「友情链接 / Friends」条目（指向当前语言的 `/links/` 或 `/en/links/`，用 `description` 输出启用友链的 HTML 列表，无友链时显示空态文案）；友链与文章并行获取并共用 TTL 缓存，后台修改友链后 60 秒内自动反映
- 响应头：HTML `Cache-Control: public, max-age=0, must-revalidate`；Node 托管的 `/_astro/*` 哈希资源自带 `public, max-age=31536000, immutable`，`/projects/*` 通过 Nginx 静态 location 设置 `public, max-age=31536000, immutable`（Node 直出为 `public, max-age=0`）；数据层短 TTL 内存缓存（`SITE_DATA_CACHE_TTL_SECONDS`，默认 60s）降低 TTFB
- JSON-LD：`WebSite`、`Person`、`ProfilePage`、`BlogPosting`、`SoftwareApplication`、`ImageGallery`、`AboutPage`、`BreadcrumbList`
- `llms.txt`：面向 AI 生成式搜索的站点摘要与核心链接清单（含中英文页面、文章、工具、社交账号）
- 正文渲染不依赖 JS；仅灯箱、主题切换、留言、友链申请、Hero 打字机动画与访问统计使用脚本

## 主题与配色

配色取自旧站 favicon 的暖纸底色与赭红点缀（`src/styles/global.css` 的 `:root` 与 `.dark` 令牌）。主题键沿用 `qianlu.theme`，首帧前内联脚本应用暗色类避免闪白。

## 全站背景

`BaseLayout.astro` 在 `<body>` 顶部输出固定装饰背景层 `.site-bg`（`aria-hidden="true"`、`pointer-events: none`、`position: fixed; inset: 0; z-index: 0`），主内容区 `relative z-10`、页脚 `relative z-10`、Header `fixed z-40` 都覆盖其上，不影响布局、点击与卡片 transform；Hero 与文章 / 关于页通栏 banner 自带不透明背景覆盖在最上方，页脚保持原有底色。

- 背景摄影作品：`.site-bg` 底部新增 `.site-bg-photo`（`position: absolute; inset: 0; background-size: cover; background-position: center; pointer-events: none`）与 `.site-bg-photo-mask` 主题融合遮罩：日间使用 `/bg/day.webp`（纤璐拍摄的白猫特写），白色 / 淡粉彩高不透明度遮罩（约 `0.74–0.85`）让页面保持明亮通透、照片隐约透出；夜间 `.dark .site-bg-photo` 切换 `/bg/night.webp`（上海夜景 + 月亮），深紫 / 靛蓝半透明遮罩（约 `0.54–0.67`）让夜景透出但不压文字。图片位于网格 / 丝带 / 星屑等装饰层之下、主内容与页脚之下，不参与视差与动画；图片不可用或未加载时自动回退到原有 `.site-bg` 渐变。素材来源：纤璐不会玩摄影的原创摄影作品（GitHub `QianQianLuLu1/Xianlu-s-Personal-Webpage` 作品集 `photo-02`、`photo-20`），经压缩为 WebP 放入 `public/bg/`；感谢纤璐的摄影作品。
- 日间（默认）：干净的近白底（`#ffffff → #fdfdff → #fbfcff`），只在角落保留几乎不可见的珍珠冷光（冷白 / 淡珠光径向渐变），不再用大面积天空蓝 / 薰衣草紫 / 淡粉 / 薄荷 / 奶油或桃橙色块铺底，远看就是白背景（也不使用任何巨大 3D 光球 / 气泡与 bokeh 大光斑）。层次保留但非常克制：远景中性浅灰科技网格 / 点阵（`site-bg-grid`）+ 极淡冷灰山丘 / 云海剪影（`site-bg-hills`）+ 珠光白柔焦帘幕（`site-bg-aurora-curtain-a/b`）与斜向流光带（`site-bg-aurora`）+ 淡灰星轨同心圆（`site-bg-rings-a/b`）+ 18 个极稀疏淡灰星屑（`site-bg-star`）；画面上下边缘的 2 条液态玻璃丝带（`site-bg-ribbon-a/b`，内联 SVG，渐变变量 `--site-ribbon-1/2/3` 改为极浅珍珠冷白 `#e8f0ff / #f6ecff / #e8f6f2` 并降低不透明度，只留白色高光细边）与 1 条液态玻璃流光细丝（`site-bg-filament-a`，白色高光 / 极淡冷白描边扫过）；上层叠加极淡白色珠光斜带（`site-bg-sheen`）、极轻中性暗角（`site-bg-vignette`）与更淡的内联 SVG `feTurbulence` 噪点颗粒（`site-bg-noise`）。主内容毛玻璃卡片在白底与背景照片上依靠半透明白玻璃底、亮边描边与柔和投影保持清晰边界。
- 夜间（`.dark`）：保持现有深紫靛蓝星夜底 + 青蓝 / 粉紫液态玻璃丝带与流光细丝（通过 `--site-ribbon-*` 变量切换为高饱和夜色渐变）、粉紫 / 青蓝极光帘幕、偏紫网格与星屑、暗角与噪点，与日间白色背景明显不同，切换主题纯 CSS 即时生效。
- 动画以 `transform` / `opacity` 为主（网格漂移 46s、丝带漂移 46s/58s、流光细丝扫过 22s、极光 24s、帘幕 18s/23s、山丘呼吸 28s、珠光带 26s、星轨 170s/210s、星屑微闪 3–7s），不使用大面积 `blur` 滤镜；`prefers-reduced-motion: reduce` 下停止全部背景动画并保留静态层次。
- 指针视差：背景各层带 `data-bg-depth`（网格 2，山丘 / 星轨 / 帘幕 3，极光 / 流光 / 星屑 / 珠光 4，丝带 5–6），复用 `BaseLayout.astro` 现有全局单一指针脚本与 rAF，将视口归一化坐标写入 `--bg-tx/--bg-ty` 并通过 CSS `translate` 与各层自身动画叠加，幅度克制；离开窗口 / 失焦 / 页面隐藏复位，`prefers-reduced-motion` 与触摸设备不启用。

## Markdown 渲染与文章目录

文章详情页正文（`.prose`）按 Hexo 主题 `hexo-theme-reimu` 风格渲染，并沿用站点 accent 粉紫与亮 / 暗两套语义令牌：

- 标题：`h2` / `h3` 通过 CSS `::before` 生成粉色 `#` 前缀（不改变 Markdown 文本、不影响 SEO 与目录），标题下方有粉色短下划线与细分隔线；`h4` 弱化为带粉色菱形标记的小标题；`id` 锚点与 `scroll-margin-top` 保留。
- 列表与行内元素：无序 / 有序列表标记使用 accent 粉色，层级缩进清晰；链接 accent 色 + hover 浅粉背景/下划线；粗体、斜体、删除线、`mark`、`kbd`、任务列表复选框均有对应样式；行内 `code` 为淡粉圆角 pill。
- 引用块：淡粉 / 淡紫毛玻璃圆角块（半透明底 + `backdrop-filter` + 顶部高光 + 柔和投影），左侧 accent 强调边，暗色主题单独覆盖为深色玻璃。
- 代码块：圆角卡片、暗色配色（暗色主题更深）、等宽字体、横向滚动与内阴影；文章页内联脚本渐进增强插入代码块头部（语言标签）与「复制 / Copy」按钮（Clipboard API，按钮 `data-copied` 状态；不支持 Clipboard API 或无 JS 时保留原生 `<pre><code class="language-...">` 静态代码块）。
- 表格与媒体：表格卡片化（圆角边框 + accent 淡色表头 + 斑马纹 + 悬停高亮 + 横向滚动）；图片 / 视频圆角居中、细边与阴影；分割线为渐变细线 + 居中星点 `✦`。
- 目录卡片（`.toc-card` / `.toc-list` / `.toc-link`）：保留右侧栏位置，粉色圆点 + 左侧引导线 + `h3` 层级缩进，悬停与当前项高亮；文章页脚本使用 passive `scroll` 监听 + `requestAnimationFrame` 节流，按标题位置切换 `.is-active` 与 `aria-current="location"`（不干扰全局指针 / 卡片脚本）；`prefers-reduced-motion: reduce` 下禁用目录与复制按钮过渡。

## 阅读体验增强

文章详情页在 Markdown 渲染与目录之外，补充了以下阅读体验能力（仅文章页输出相关元素与脚本，非文章页不显示）：

- 顶部阅读进度条（`.reading-progress` / `data-reading-progress`）：固定在视口顶部（`z-index: 60`、`pointer-events: none` 不拦截点击与导航），SSR 初始 `scaleX(0)`，由文章页内联脚本按 `scrollY / (scrollHeight - innerHeight)` 计算并更新 accent 渐变进度；使用 passive `scroll` / `resize` 监听 + `requestAnimationFrame` 节流，`prefers-reduced-motion: reduce` 下取消过渡即时更新。
- 回到顶部悬浮按钮（`.back-to-top` / `data-back-to-top`）：右下角毛玻璃圆钮（`backdrop-filter` + 高光内描边 + 柔和投影），滚动超过 `420px`（`BACK_TO_TOP_OFFSET`）后由 `data-visible="true"` 显示；点击回顶部，正常模式平滑滚动、`prefers-reduced-motion` 下即时跳转；打印时隐藏，暗色主题有深色玻璃覆盖。
- 文章版权声明卡片（`.article-copyright` / `data-article-copyright`）：位于正文结束之后、评论区与上一篇/下一篇之前，展示作者（`SITE.brand`）、文章标题、canonical 原文链接（支持 Clipboard API 渐进增强的「复制链接」按钮，无 JS / 无 Clipboard API 时仅展示链接）、发布日期与更新日期（有更新时）、许可协议 `CC BY-NC-SA 4.0`（链接 `https://creativecommons.org/licenses/by-nc-sa/4.0/`）与中英文许可说明；暗色主题沿用 `.card` 深色玻璃。
- 文章过期提醒（`.article-outdated` / `data-post-outdated`）：当最后更新时间（`updatedDate ?? pubDate`）距当前超过 `180` 天时，在正文顶部（首段 / 摘要前）显示柔和暖色提示条「本文最后更新于 {date}，已超过 {days} 天，内容可能已过时」及英文对应文案；未超过阈值不输出。阈值判断与日期计算抽为纯函数 `src/lib/article.ts`（`OUTDATED_THRESHOLD_DAYS`、`outdatedDays`、`isPostOutdated`、`getPostLastUpdated`），单测 `scripts/article.test.mjs` 使用固定 `now` 覆盖 180 天边界，不依赖真实当前日期。
- 文案：相关按钮、版权字段、过期提醒均写入 `src/i18n/ui.ts` 的 `posts`（中英文）；`scripts/acceptance.mjs` 断言进度条、回到顶部、版权声明、复制链接、过期提醒逻辑与亮暗样式、reduced-motion 与打印隐藏。

## 鼠标点击特效

全站由 `ClickEffect.astro` 输出一个 `aria-hidden="true"` 的固定特效层（`.click-fx-layer`，`position: fixed; inset: 0; z-index: 55; pointer-events: none`），样式在 `src/styles/click-fx.css`（BaseLayout 引入），不影响布局、滚动、点击与 `prefers-reduced-motion`：

- 触发条件：仅 `pointerdown` 主键（`event.button === 0` 且 `isPrimary !== false`）、`matchMedia('(hover: hover) and (pointer: fine)')` 设备且 `prefers-reduced-motion: reduce` 未开启时生效；输入框 / 文本域 / 下拉框 / `contenteditable` 内点击跳过；监听为 `{ passive: true }`，不调用 `preventDefault` / `stopPropagation`，不干扰链接、按钮、搜索弹窗、卡片与文本选择。
- 效果：每次点击在指针位置生成一圈液态玻璃涟漪（`.click-fx-ripple`：细白玻璃边 + 粉紫冷光 + 560ms 扩散淡出）与 10–14 个向外飞散的粉彩粒子（`.click-fx-particle`，四角星 `is-star` / 花瓣 `is-petal` / 圆点 `is-dot` 混合，使用粉 `#ff8fc8`、薰衣草 `#c9b6f7`、天蓝 `#8fd0ff`、薄荷 `#a8f0e0`、金 `#ffd9a0`，随机角度 / 距离 / 大小 / 旋转 / 延迟，560–880ms 内带轻微下落与透明度衰减）。
- 性能与清理：纯 CSS `transform` / `opacity` 动画，无 rAF 循环；单次最多 14 个粒子，同时存在的节点超过 140 个时跳过新特效；每个节点在 `animationend` 或 1100ms 兜底定时器后从 overlay 移除；触摸设备与 reduced-motion 下隐藏 overlay 且脚本不启用；无 JS 时仅为空的 `pointer-events: none` 容器，不影响页面。
- `scripts/acceptance.mjs` 断言特效层标记、BaseLayout 引入、触发条件（主键 / hover+fine / reduced-motion / 输入框跳过 / 无 preventDefault）、粉彩配色、粒子数量上限与清理逻辑、样式动画与无外部资源。

## 液态玻璃与毛玻璃 UI

- 卡片：`.card` 统一为毛玻璃 / 液态玻璃底——半透明玻璃背景（`color-mix(in srgb, var(--surface) 72%, transparent)` + 白色高光渐层）、`backdrop-filter: blur(16px) saturate(1.35)`（含 `-webkit-` 前缀）、细白/淡彩高光描边、`inset 0 1px 0` 顶部高光与彩色柔和投影；`.dark .card` 使用低透明深色玻璃底 + 亮边高光。所有 `.card`（文章卡、工具卡、侧栏卡、时间线卡、关于页人物/链接/社交/项目卡、TOC、留言 / 友链表单、404 等）共享该玻璃质感，同时保留各自强调色、`::before` 装饰与卡片翘动/光效（`backdrop-filter` 不影响 `transform` 翘动）。
- 玻璃通透视感（`src/styles/glass-fx.css`，在 `global.css` 之后导入、位于 `@layer components`）：日间卡片主玻璃填充降至约 `0.16–0.24` 白色 + 顶部斜向高光 `0.3`，夜间深紫玻璃主填充约 `0.28–0.36`，均配合 `backdrop-filter: blur(30px) saturate(1.7 / 1.6)`、细白高光边与柔和浅投影（不加重深色阴影）；日间 `html:not(.dark) .site-bg` 保持白底并铺很淡的蓝/粉/紫/薄荷柔光让玻璃可折射层次；夜间 `.dark .card` 覆盖并重新声明 `data-glare` / `card-hover:hover` 状态描边，保留 `data-tilting` 翘动状态。
- 导航：滚动后的 Header（`.site-header[data-scrolled="true"]`）为毛玻璃条（`blur(20px) saturate(1.5)` + 半透明底 + 亮边高光 + 柔和投影），`.dark` 有深色玻璃覆盖；首页日间 Hero 的透明导航保持亮底深字，文章 / 关于页 dark overlay 与夜间首页 Hero 保持白色叠层。
- 按钮与胶囊：Hero 主/次按钮、Hero 社交圆钮、关于页人物锚点胶囊与链接按钮 / 社交卡 / 项目卡、文章与关于页 banner 的 pill 均使用半透明玻璃底 + `backdrop-filter` 模糊 + 高光内描边；`tag-chip` 与角色 pill 使用轻量半透明玻璃底（不加模糊以控制性能）；`prefers-reduced-motion` 下禁用相关过渡。
- 降级：`@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` 下提高卡片与 Header 玻璃底不透明度，保持可读性。

## 卡片交互

- 全站卡片统一使用 `src/styles/global.css` 的 `.card` 封装：3D 翘动变量（`--rx/--ry/--lift/--zoom`）、跟随鼠标的光斑（`--mx/--my`）与 `::after` 光效；文章卡（PostCard）、工具卡（ToolCard）、侧栏各卡片、文章列表时间线卡（`.timeline-card`）以及关于页人物卡（`.about-person-card`）/链接按钮（`.about-link-btn`）/社交卡（`.about-social-link`）/项目卡（`.about-project-card`）都带 `card` 类，自定义强调色、边框、渐变与 `::before` 装饰保留，不再各自写 `hover transform`。
- `src/layouts/BaseLayout.astro` 底部脚本使用单一全局 `pointermove` / `pointerdown` 监听 + `requestAnimationFrame` 节流：维护全局指针坐标，在 rAF 内用每张卡片的 `getBoundingClientRect()` 换算该卡片自己的 `--mx/--my`，鼠标跨卡片移动时同一套坐标驱动光斑连续移动；`data-glare` 在卡片范围内及相邻 28px 邻域点亮，离开所有卡片 / 离开窗口（`pointerout`、`blur`、`visibilitychange`）时统一清除并复位；`data-tilting` 只对指针所在的最内层 `.card` 生效（嵌套卡片不叠加 transform）。翘动参数：最大倾角 `MAX_TILT = 14°`、抬起 `-8px`、缩放 `1.03`，`.card` 使用 `perspective(900px)`，翘动时过渡 `transform 0.09s ease-out`（移出后按基础曲线平滑复位），`.card[data-tilting="true"]` 叠加 accent 描边、`0 0 30px -6px` 光晕与 `0 28px 60px -22px` 深投影，并设置 `backface-visibility: hidden` 避免文字模糊。`prefers-reduced-motion: reduce` 时禁用翘动与过渡、保留光效；`hover: hover` + fine pointer 判定，触摸设备不启用。
