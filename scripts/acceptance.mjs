import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fetchPage, startSsrServer } from './lib/ssr-server.mjs'
import { XMLParser } from 'fast-xml-parser'
import { SOCIAL_LINKS } from '../src/data/social.ts'
import { ui } from '../src/i18n/ui.ts'
import { isPostOutdated } from '../src/lib/article.ts'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const distDir = join(root, 'dist')
const srcDir = join(root, 'src')
const removedEndpoint = '/api/site/settings'
const textExtensions = new Set(['.html', '.js', '.mjs', '.css', '.xml', '.txt', '.json', '.svg', '.map', '.ts', '.tsx', '.astro', '.md'])
const releases = [
  { slug: 'meowstarmap', repo: 'MeowStarMap', version: '3.0.0', tag: 'MeowStarMap-3.0.0' },
  { slug: 'flashgaze', repo: 'FlashGaze', version: '0.3.0', tag: 'skill-v0.3.0' },
  { slug: 'nikki-doctor', repo: 'infinity-nikki-doctor', version: '0.11.0', tag: 'v0.11.0' }
]

function read(relativePath) {
  return readFileSync(join(root, relativePath), 'utf8')
}

function decodeHtml(text) {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function listTextFiles(dir) {
  const files = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const stats = statSync(full)
    if (stats.isDirectory()) {
      files.push(...listTextFiles(full))
    } else if (textExtensions.has(name.slice(name.lastIndexOf('.'))) || name.endsWith('.astro')) {
      files.push(full)
    }
  }
  return files
}

// 构建产物与源码静态检查
assert.ok(existsSync(join(distDir, 'server', 'entry.mjs')), '构建产物应包含 SSR 入口 dist/server/entry.mjs')
assert.ok(existsSync(join(distDir, 'client')), '构建产物应包含静态资源目录 dist/client')

const bannedSources = [
  ...listTextFiles(distDir).map((file) => ({ label: relative(root, file), file })),
  ...listTextFiles(srcDir).map((file) => ({ label: relative(root, file), file }))
]
for (const { label, file } of bannedSources) {
  assert.ok(
    !readFileSync(file, 'utf8').includes(removedEndpoint),
    `${label} 不应再引用已移除的 ${removedEndpoint}`
  )
}

const contentSource = read('src/lib/content.ts')
assert.ok(!/\bgetSettings\b/.test(contentSource), 'src/lib/content.ts 不应再包含 getSettings')
assert.ok(!/\bSiteSettings\b/.test(contentSource), 'src/lib/content.ts 不应再包含 SiteSettings')
for (const file of listTextFiles(srcDir)) {
  assert.ok(
    !readFileSync(file, 'utf8').includes('getSettings'),
    `${relative(root, file)} 不应再引用 getSettings`
  )
}

// 作品集照片已迁到后端托管，仓库不再携带静态照片目录或 /photos/ 引用
assert.ok(!existsSync(join(root, 'public/photos')), 'public/photos 静态照片目录应已移除')
assert.ok(!existsSync(join(root, 'src/data/photos.json')), 'src/data/photos.json 应已移除')
for (const file of listTextFiles(srcDir)) {
  assert.ok(
    !readFileSync(file, 'utf8').includes('/photos/'),
    `${relative(root, file)} 不应再引用静态 /photos/ 路径`
  )
}

// 启动 SSR 构建产物，验证页面与 SEO 端点
const server = await startSsrServer({
  env: { ADMIN_API_BASE: '', SITE_DATA_CACHE_TTL_SECONDS: '0' }
})

try {
  const home = await fetchPage(server.baseUrl, '/')
  assert.equal(home.status, 200, '首页应返回 200')
  const homeHtml = decodeHtml(home.text)
  assert.ok(homeHtml.includes('用镜头收藏温度，用代码整理灵感。'), '中文首页应包含默认标语')
  assert.ok(homeHtml.includes('申请友链'), '首页侧栏应包含申请友链入口')
  // 站点信息卡片：离线/未配置后台时仍展示运行天数与文章数，降级隐藏访问量
  assert.ok(homeHtml.includes('data-site-info'), '首页侧栏应包含站点信息卡片')
  assert.ok(homeHtml.includes('站点信息'), '站点信息卡片应使用中文标题')
  assert.match(homeHtml, /data-site-info="running-days"[^>]*>\s*\d+\s*<span/, '站点信息卡片应渲染运行天数')
  assert.match(homeHtml, /data-site-info="posts"[^>]*>\s*\d+\s*<span/, '站点信息卡片应渲染文章数')
  assert.ok(!homeHtml.includes('data-site-info="total-views"'), '未配置后台时不应展示总访问量')
  assert.ok(!homeHtml.includes('data-site-info="today-views"'), '未配置后台时不应展示今日访问量')
  assert.ok(homeHtml.includes('<link rel="canonical" href="https://www.qianqianlulu.cn/">'), '首页应含 canonical')
  assert.ok(homeHtml.includes('hreflang="zh-CN"') && homeHtml.includes('hreflang="en"') && homeHtml.includes('hreflang="x-default"'), '首页应含完整 hreflang 互指')
  assert.equal(home.headers.get('cache-control'), 'public, max-age=0, must-revalidate', 'HTML 应设置必须重新验证的缓存头')

  const enHome = await fetchPage(server.baseUrl, '/en/')
  assert.equal(enHome.status, 200, '英文首页应返回 200')
  assert.ok(
    decodeHtml(enHome.text).includes('Warmth through a lens, inspiration through code.'),
    '英文首页应包含 i18n 默认标语'
  )
  assert.ok(enHome.text.includes('<link rel="canonical" href="https://www.qianqianlulu.cn/en/">'), '英文首页应含英文 canonical')
  assert.ok(enHome.text.includes('Site Info') && enHome.text.includes('Running for'), '英文首页应使用英文站点信息文案')

  // Hero 与后续区块在 SSR 中完整可读，两个语种共用同一视觉结构。
  const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  for (const [label, html, tagline] of [
    ['中文首页', homeHtml, '用镜头收藏温度，用代码整理灵感。'],
    ['英文首页', decodeHtml(enHome.text), 'Warmth through a lens, inspiration through code.']
  ]) {
    const hero = html.match(/<section id="home"[^>]*>[\s\S]*?<\/section>/)?.[0]
    assert.ok(hero, `${label}应渲染首屏`)
    assert.match(hero, new RegExp(`<p[^>]*>\\s*${escapeRegExp(tagline)}\\s*<\\/p>`), `${label}初始 HTML 应含完整标语`)
    assert.match(hero, /<h1[^>]*text-display[^>]*>纤璐不会玩摄影<\/h1>/)
    assert.match(hero, /href="#home-content"/)
    assert.ok(!hero.includes('data-typewriter'))
    const ids = ['home', 'home-content', 'tools', 'latest-posts', 'journey', 'about']
    let previous = -1
    for (const id of ids) {
      const position = html.indexOf(`id="${id}"`)
      assert.ok(position > previous, `${label}区块顺序错误或缺少 #${id}`)
      previous = position
    }
    const journey = html.match(/<section id="journey"[\s\S]*?<\/section>/)?.[0]
    assert.equal(journey?.match(/data-enter-card=/g)?.length, 4, '缺少后台照片时保留全部阶段文字')
    assert.doesNotMatch(journey, /<img\b/, '无后台照片时不生成占位图请求')
    assert.doesNotMatch(html, /<section id="gallery"/, '无照片时首页不展示空作品区')
    assert.match(html, /data-guides\b/, '本地随站稿应开启科普专栏')
    assert.match(html, /aria-expanded="false" aria-controls="home-sidebar-info"/)
    assert.match(html, /id="home-sidebar-info"/)
    assert.equal(html.match(/<article[^>]*\bpost-card\b/g)?.length, 3, '最新文章区展示三篇文章')
    assert.match(html, /data-sidebar-profile/)
    assert.match(html, /<button[^>]*id="theme-toggle"/)
    assert.match(html, /data-search-open/)
    assert.match(html, /<details[^>]*mobile-menu/)
    assert.match(html, /<details[^>]*mobile-menu[\s\S]*?<nav[^>]*>[\s\S]*?<a [^>]*tabindex="0"/, '移动端菜单支持键盘顺序聚焦')
    assert.match(html, /<nav[^>]*site-nav[^>]*>[\s\S]*?aria-current="page"/)
  }

  // 主按钮始终跳到第二屏的项目区。工具详情、工具源码和站点仓库各有独立入口。
  const enHomeHtml = decodeHtml(enHome.text)
  for (const [label, html, prefix, projectsLabel, postsLabel] of [
    ['中文首页', home.text, '', '看开源项目', '读最新文章'],
    ['英文首页', enHome.text, '/en', 'Explore open-source projects', 'Read the latest posts']
  ]) {
    const hero = html.match(/<section id="home"[^>]*>[\s\S]*?<\/section>/)[0]
    const primary = hero.match(/<a[^>]*hero-btn-primary[^>]*>[\s\S]*?<\/a>/)[0]
    const secondary = hero.match(/<a[^>]*hero-btn-ghost[^>]*>[\s\S]*?<\/a>/)[0]
    assert.ok(primary.includes('href="#tools"') && primary.includes(projectsLabel), label)
    assert.ok(secondary.includes('href="#latest-posts"') && secondary.includes(postsLabel), label)
    assert.doesNotMatch(primary + secondary, /target="_blank"/)
    assert.ok(!hero.includes('meow.qianqianlulu.cn'))
    assert.equal(html.match(/<section\b[^>]*\bid="tools"/g)?.length, 1, label)
    const tools = html.match(/<section\b[^>]*\bid="tools"[^>]*>[\s\S]*?<\/section>/)[0]
    const projects = tools.match(/<article\b[^>]*data-project="[^"]+"[^>]*>[\s\S]*?<\/article>/g) ?? []
    assert.equal(projects.length, releases.length, label)
    const external = (block, url) => {
      const links = (block.match(/<a\b[^>]*>/g) ?? []).filter(link => link.includes('href="' + url + '"'))
      assert.equal(links.length, 1, label + ' 应有唯一入口 ' + url)
      assert.match(links[0], /target="_blank"/)
      assert.match(links[0], /rel="noopener noreferrer"/)
    }
    for (const [index, { slug, repo, version }] of releases.entries()) {
      const card = projects[index]
      const path = prefix + '/tools/' + slug + '/'
      assert.ok(card.includes('data-project="' + slug + '"') && card.includes('data-preview-path="' + path + '"'), label + ' ' + slug)
      assert.ok(card.match(/<a\b[^>]*\bprimary-link\b[^>]*>/)?.[0].includes('href="' + path + '"'), path)
      assert.match(card, /data-preview-title\b/)
      assert.match(card, /data-preview-cover\b/)
      assert.ok(card.includes('v' + version), slug + ' 首页项目卡应显示正式版本号')
      external(card, 'https://github.com/QianQianLuLu1/' + repo)
    }
    external(tools, 'https://meow.qianqianlulu.cn')
    const more = tools.replace(/<article\b[^>]*>[\s\S]*?<\/article>/g, '')
    external(more, 'https://github.com/QianQianLuLu1/QianLu-Personal-Website')
    external(more, 'https://github.com/QianQianLuLu1?tab=repositories')
  }

  // Hero 社交入口沿用博客五个外链，排列在参考页按钮下方。
  const heroSocialLabels = {
    zh: { douyin: '抖音', bilibili: '哔哩哔哩', xiaohongshu: '小红书', qq: 'QQ', github: 'GitHub' },
    en: { douyin: 'Douyin', bilibili: 'Bilibili', xiaohongshu: 'Xiaohongshu', qq: 'QQ', github: 'GitHub' }
  }
  assert.equal(SOCIAL_LINKS.length, 5, 'Hero 社交入口应覆盖 5 个平台')
  for (const [label, html, lang] of [
    ['中文首页', homeHtml, 'zh'],
    ['英文首页', enHomeHtml, 'en']
  ]) {
    const preview = html.match(/<section id="about"[\s\S]*?<\/section>/)?.[0]
    const people = preview?.match(/<a\b[^>]*data-home-person="[^"]+"[^>]*>/g) ?? []
    assert.equal(people.length, 2, label + '关于区应直接链接到两位开发者')
    for (const id of ['qianlu', 'henji']) {
      const link = people.find(tag => tag.includes('data-home-person="' + id + '"'))
      assert.ok(link?.includes('href="' + (lang === 'en' ? '/en' : '') + '/about/#person-' + id + '"'), label + ' ' + id)
    }
    const navMatch = html.match(/<nav[^>]*data-hero-social[^>]*>[\s\S]*?<\/nav>/)
    assert.ok(navMatch, `${label}应包含 Hero 社交入口容器`)
    const visibleText = decodeHtml(navMatch[0].replace(/<[^>]+>/g, '')).trim()
    assert.equal(visibleText, '', `${label} Hero 社交入口应只显示图标，不出现可见文字`)
    const ctaIndex = html.indexOf('hero-btn-ghost')
    assert.ok(ctaIndex > 0, `${label}应包含 Hero 主按钮`)
    assert.ok(navMatch.index > ctaIndex, `${label}社交入口整行应位于两个 CTA 之后`)
    for (const link of SOCIAL_LINKS) {
      const anchor = navMatch[0].match(
        new RegExp(`<a[^>]*data-hero-social-link="${link.id}"[^>]*>[\\s\\S]*?<\\/a>`)
      )
      assert.ok(anchor, `${label} Hero 应包含 ${link.id} 社交入口`)
      assert.ok(anchor[0].includes(`href="${link.url}"`), `${label} ${link.id} 应指向 ${link.url}`)
      assert.ok(anchor[0].includes('target="_blank"'), `${label} ${link.id} 应在新标签页打开`)
      assert.ok(
        anchor[0].includes('rel="noopener noreferrer"'),
        `${label} ${link.id} 应设置 rel="noopener noreferrer"`
      )
      const expectedLabel = heroSocialLabels[lang][link.id]
      assert.ok(anchor[0].includes(`aria-label="${expectedLabel}"`), `${label} ${link.id} 应有 aria-label「${expectedLabel}」`)
      assert.ok(anchor[0].includes(`title="${expectedLabel}"`), `${label} ${link.id} 应有 title「${expectedLabel}」`)
      assert.ok(anchor[0].includes('<svg'), `${label} ${link.id} 应渲染内联 svg 图标`)
      assert.ok(anchor[0].includes('viewBox="0 0 24 24"'), `${label} ${link.id} 图标应统一 viewBox="0 0 24 24"`)
      assert.ok(anchor[0].includes('aria-hidden="true"'), `${label} ${link.id} 图标应 aria-hidden`)
      assert.ok(anchor[0].includes('focusable="false"'), `${label} ${link.id} 图标应 focusable="false"`)
    }
    assert.equal(navMatch[0].match(/data-hero-social-link=/g)?.length, SOCIAL_LINKS.length)
  }

  const cardCss = read('src/styles/global.css')
  const themeCss = read('src/styles/portfolio.css')
  const reducedCss = [...cardCss.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\n\}/g)]
    .map((match) => match[0]).join('\n')
  assert.ok(homeHtml.includes('data-hero'), '首页应包含 Hero 容器')
  assert.equal(homeHtml.match(/aurora-blob aurora-blob-\d/g)?.length, 4, '极光背景应包含四色光斑')
  assert.equal(homeHtml.match(/class="float-shape /g)?.length, 4, '应保留参考页的圆环与浮点')
  assert.match(homeHtml, /aurora-grain/)
  assert.match(homeHtml, /<canvas[^>]*aria-hidden="true"/)
  assert.doesNotMatch(homeHtml, /class="site-bg"|hero-cloud-band|data-click-fx/)
  assert.match(homeHtml, /localStorage\.getItem\('qianlu.theme'\)/)
  assert.ok(homeHtml.includes('data-overlay-theme="light"'), '首页 Header 应使用日间亮底叠加主题')
  assert.ok(homeHtml.includes('全网同名') || homeHtml.includes('Same name everywhere'), 'Hero 应保留 badge 内容')
  assert.ok(homeHtml.includes('向下滚动') || homeHtml.includes('Scroll down'), 'Hero 应保留底部滚动提示')

  const heroSource = read('src/components/portfolio/Hero.tsx')
  assert.match(heroSource, /import\('gsap\/ScrollTrigger'\)/)
  assert.match(heroSource, /ctx\.revert\(\)/)
  assert.match(heroSource, /prefers-reduced-motion: reduce/)
  assert.match(themeCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.aurora-blob,[\s\S]*?animation: none/)
  assert.match(cardCss, /astro-island\[ssr\][\s\S]*?opacity: 1 !important/)
  assert.match(themeCss, /--deep-1: #024f97/)
  assert.match(themeCss, /--energy-4: #7baed1/)
  assert.match(themeCss, /\.dark\s*\{[^}]*--accent: var\(--energy-4\)/)
  assert.match(themeCss, /--font-sans:[^;]*Inter Variable[^;]*Noto Sans SC Variable/)
  assert.match(themeCss, /--radius-card: 24px/)
  assert.match(themeCss, /\.glass-tier2\s*\{[\s\S]*?backdrop-filter:/)
  assert.match(cardCss, /\.site-header\[data-scrolled="true"\][\s\S]*?backdrop-filter:/)
  assert.match(homeHtml, /window\.scrollY > 80/)
  assert.match(homeHtml, /href="\/en\/" hreflang="en"/)
  assert.match(enHomeHtml, /href="\/" hreflang="zh-CN"/)

  // 侧栏资料卡：GitHub 头像（失败回退首字）、品牌名、标语与三列统计
  for (const { label, html, tagline, labels } of [
    {
      label: '中文首页',
      html: homeHtml,
      tagline: '用镜头收藏温度，用代码整理灵感',
      labels: { posts: '文章', tags: '标签', categories: '分类' }
    },
    {
      label: '英文首页',
      html: enHomeHtml,
      tagline: 'Warmth through a lens, inspiration through code',
      labels: { posts: 'Posts', tags: 'Tags', categories: 'Categories' }
    }
  ]) {
    const profile = html.match(/<section[^>]*data-sidebar-profile[^>]*>[\s\S]*?<\/section>/)
    assert.ok(profile, `${label}侧栏应包含资料卡`)
    assert.ok(profile[0].includes('data-sidebar-avatar'), `${label}资料卡应包含头像容器`)
    const avatar = profile[0].match(/<img[^>]*src="https:\/\/github\.com\/QianQianLuLu1\.png\?size=240"[^>]*>/)
    assert.ok(avatar, `${label}资料卡应使用 GitHub 头像`)
    assert.ok(avatar[0].includes('loading="lazy"'), `${label}资料卡头像应懒加载`)
    assert.ok(avatar[0].includes('decoding="async"'), `${label}资料卡头像应异步解码`)
    assert.ok(avatar[0].includes('referrerpolicy="no-referrer"'), `${label}资料卡头像应设置 referrerpolicy`)
    assert.ok(avatar[0].includes('onerror='), `${label}资料卡头像加载失败应降级为首字`)
    assert.ok(profile[0].includes('纤璐不会玩摄影'), `${label}资料卡应显示品牌名`)
    assert.ok(profile[0].includes(tagline), `${label}资料卡应显示标语`)
    assert.ok(!profile[0].includes('这里记录摄影作品'), `${label}资料卡应移除旧 aboutText 段落`)
    for (const [key, labelText] of Object.entries(labels)) {
      assert.ok(profile[0].includes(labelText), `${label}资料卡应显示「${labelText}」统计标签`)
      const stat = profile[0].match(new RegExp(`data-sidebar-stat="${key}"[^>]*>\\s*(\\d+)\\s*<`))
      assert.ok(stat, `${label}资料卡应显示 ${key} 统计数字`)
    }
  }

  const zhLinks = await fetchPage(server.baseUrl, '/links/')
  assert.equal(zhLinks.status, 200, '中文友链页应返回 200')
  assert.ok(zhLinks.text.includes('data-friend-application'), '中文友链页应包含申请表单组件')
  assert.ok(zhLinks.text.includes('请先在贵站挂上本站友链'), '中文友链页应说明先挂本站友链')
  assert.ok(zhLinks.text.includes('name="honeypot"'), '中文友链页应包含蜜罐字段')
  assert.ok(zhLinks.text.includes('https://www.qianqianlulu.cn/'), '中文友链页应展示本站地址')

  const enLinks = await fetchPage(server.baseUrl, '/en/links/')
  assert.equal(enLinks.status, 200, '英文友链页应返回 200')
  assert.ok(enLinks.text.includes('Apply for a Link Exchange'), '英文友链页应使用英文语言包')

  const gallery = await fetchPage(server.baseUrl, '/gallery/')
  assert.equal(gallery.status, 200, '作品集页应返回 200')
  assert.ok(gallery.text.includes('还没有照片'), '未配置后台时作品集应显示空态')
  assert.match(gallery.text, /href="\/posts\/photography-journey\/"/)
  assert.doesNotMatch(gallery.text, /data-gallery-filters/)
  assert.match((await fetchPage(server.baseUrl, '/en/gallery/')).text, /href="\/en\/posts\/photography-journey\/"/)

  // 两栏布局回归：带侧栏的外层 grid 需 items-start，避免左侧内容卡片被侧栏高度拉伸
  const twoColGridRe = /<div class="[^"]*items-start[^"]*lg:grid-cols-\[minmax\(0,1fr\)_300px\]/
  for (const path of [
    '/',
    '/en/',
    '/posts/',
    '/en/posts/',
    '/tools/',
    '/about/',
    '/guestbook/',
    '/links/',
    '/tags/%E6%91%84%E5%BD%B1/',
    '/categories/%E5%BC%80%E6%BA%90%E5%B7%A5%E5%85%B7/'
  ]) {
    const page = await fetchPage(server.baseUrl, path)
    assert.equal(page.status, 200, `${path} 应返回 200`)
    assert.match(page.text, twoColGridRe, `${path} 外层两栏 grid 应包含 items-start，避免被侧栏拉伸`)
  }
  const toolsLayout = await fetchPage(server.baseUrl, '/tools/')
  assert.ok(toolsLayout.text.includes('content-start'), '/tools/ 工具卡网格应设置 content-start 防止拉伸')

  assert.match(homeHtml, /<article[^>]*\bcard-lift\b[^>]*post-card/)
  assert.match(toolsLayout.text, /<article[^>]*\bcard-lift\b[^>]*data-slot="card"/)
  const postsPage = await fetchPage(server.baseUrl, '/posts/')
  assert.match(postsPage.text, /<a [^>]*\btimeline-card\b/)
  for (const prefix of ['', '/en']) {
    const list = (await fetchPage(server.baseUrl, prefix + '/tools/')).text
    for (const { slug, repo, version, tag } of releases) {
      const path = prefix + '/tools/' + slug + '/'
      const detail = await fetchPage(server.baseUrl, path)
      assert.equal(detail.status, 200)
      assert.ok(list.includes('href="' + path + '#changelog"'))
      assert.ok(detail.text.includes('href="' + prefix + '/tools/"'), '工具详情应保留本语言返回链接')
      assert.ok(detail.text.includes('data-tool-detail') && detail.text.includes('sticky top-24'))
      for (const name of ['overview', 'features', 'quickstart', 'changelog', 'links']) {
        assert.ok(detail.text.includes('href="#' + name + '"') && detail.text.includes('id="' + name + '"'))
      }
      const log = detail.text.match(/<ol[^>]*data-changelog[^>]*>[\s\S]*?<\/ol>/)?.[0]
      assert.ok(log, path + ' 应展示更新日志')
      const entries = [...log.matchAll(/<details\b[^>]*>/g)].map(m => m[0])
      assert.equal(entries.length, 4, path)
      assert.match(entries[0], /\bopen\b/)
      assert.ok(entries.slice(1).every(entry => !entry.includes(' open')))
      const repoUrl = 'https://github.com/QianQianLuLu1/' + repo
      assert.ok(detail.text.includes('href="' + repoUrl + '"'))
      const schema = [...detail.text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map(m => JSON.parse(m[1])).find(item => item['@type'] === 'SoftwareApplication')
      assert.equal(schema.softwareVersion, version)
      assert.equal(schema.downloadUrl, repoUrl + '/releases/tag/' + tag)
      assert.ok(detail.text.includes('href="' + schema.downloadUrl + '"'))
      if (slug === 'meowstarmap') {
        assert.ok(log.includes(prefix ? 'In development' : '开发中'))
        assert.equal(schema.featureList.length, 5)
        assert.equal(new URL(schema.releaseNotes).pathname, path)
        assert.equal(new URL(schema.releaseNotes).hash, '#changelog')
        assert.ok(detail.text.includes('MeowStarMap-Installer-3.0.0.exe'))
        assert.doesNotMatch(detail.text, /releases\/tag\/MeowStarMap-3\.0\.1|Installer-3\.0\.1\.exe/)
        assert.match(log, /data-version="3\.0\.1" data-status="development"/)
        assert.match(log, /data-source-progress[\s\S]*datetime="2026-12-27"[\s\S]*ParamBox/)
        assert.match(log, /data-plugin-progress[\s\S]*datetime="2026-12-29"[\s\S]*7dc5b735[\da-f]+\/meow-star-map\/plugins\/meow-editor/)
        assert.match(log, /data-version="3\.0\.0" data-status="stable"[\s\S]*datetime="2026-12-19"/)
        assert.ok(detail.text.includes('href="' + prefix + '/posts/meowstarmap-3-0/"'))
        assert.ok(detail.text.includes('href="https://plugin.qianqianlulu.cn/"'))
        assert.equal((detail.text.match(/name="ms-layout"/g) ?? []).length, 4)
        assert.equal((detail.text.match(/name="ms-tour"/g) ?? []).length, 5)
        assert.equal((detail.text.match(/name="ms-plugins"/g) ?? []).length, 5)
        assert.equal((detail.text.match(/data-plugin-demo="/g) ?? []).length, 14)
        assert.equal((detail.text.match(/name="ms-motion-group"/g) ?? []).length, 5)
        assert.equal((detail.text.match(/name="ms-installer"/g) ?? []).length, 4)
        assert.equal((detail.text.match(/name="ms-editor"/g) ?? []).length, 5)
        for (const shot of ['scan', 'home', 'video', 'profiles', 'catalog', 'hidden', 'history', 'install-failure', 'uninstall-warning']) {
          assert.ok(detail.text.includes('data-screenshot="' + shot + '"'), shot)
        }
        const media = new Set(detail.text.match(/\/projects\/meowstarmap\/[a-z0-9-]+\.webp/g))
        for (const image of media) {
          assert.ok(existsSync(join(distDir, 'client', image)), '缺少导览资源 ' + image)
        }
        assert.deepEqual([...detail.text.matchAll(/data-plugin="([^"]+)"/g)].map(m => m[1]), [
          'flashgaze', 'dedup', 'tools', 'editor', 'footprints', 'yearbook', 'assistant', 'sync',
          'cross-share', 'cube', 'cleaner', 'doctor', 'market', 'updates'
        ])
        assert.match(detail.text, /data-plugin="editor"[^]*?200 MB[^]*?3\.0\.0/)
        assert.match(detail.text, /data-plugin="sync"[^]*?nikkisync-plugin/)
        assert.ok(detail.text.includes('MSM_TELEMETRY_DISABLED=1'))
      } else {
        assert.doesNotMatch(detail.text, /data-screenshot=|data-source-progress|data-plugin=/)
        assert.ok(detail.text.includes('data-project-flow="' + slug + '"'), path + ' 应展示操作流程')
        assert.ok(entries[0].includes('data-version="' + version + '"') && entries[0].includes('data-status="stable"'), path)
        assert.doesNotMatch(log, /data-status="development"/)
      }
      if (slug === 'flashgaze') {
        assert.ok(detail.text.includes('flashgaze-0.3.0.zip'))
        assert.ok(detail.text.includes('python -I scripts/fg.py --check'))
        const articlePath = prefix + '/posts/flashgaze-scoring-cli/'
        assert.ok(detail.text.includes('href="' + articlePath + '"'))
        const article = await fetchPage(server.baseUrl, articlePath)
        assert.equal(article.status, 200, articlePath)
        assert.ok(
          article.text.includes('<pre><code class="language-bash">'),
          'Markdown 代码块应保留 <pre><code class="language-..."> 输出，无 JS 仍可读'
        )
        for (const [url, html] of [[path, detail.text], [articlePath, article.text]]) {
          const blocks = [...html.matchAll(/<pre\b[^>]*>\s*<code\b[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/g)]
            .map(([, code]) => decodeHtml(code.replace(/<[^>]+>/g, '')).trim())
          assert.ok(blocks.includes('flashgaze score ./photos --no-vlm --json --output report.json'),
            url + ' 的 FlashGaze 报告示例应显式指定 --json')
          assert.doesNotMatch(blocks.join('\n'), /flashgaze score \.\/photos --no-vlm --output report\.json/,
            url + ' 仍包含缺少 --json 的旧示例')
        }
      }
      if (slug === 'nikki-doctor') {
        assert.ok(detail.text.includes('infinity-nikki-doctor-0.11.0.zip'))
        assert.ok(detail.text.includes('infinity-nikki-doctor-0.11.0-marketplace.zip'))
        assert.ok(detail.text.includes('/blob/v0.11.0/evidence/quality-review/README.md'))
        const guides = ['nikki-pc-troubleshooting', 'nikki-graphics-settings', 'nikki-shader-cache']
        for (const guide of guides) {
          const url = prefix + '/posts/' + guide + '/'
          assert.ok(detail.text.includes('href="' + url + '"'))
          const article = await fetchPage(server.baseUrl, url)
          assert.equal(article.status, 200)
          assert.ok(article.text.includes('property="og:image" content="https://www.qianqianlulu.cn/projects/nikki-doctor-cover.webp"'))
          const body = article.text.match(/<div class="prose"[^>]*>([\s\S]*?)<\/div>/)?.[1]
          assert.ok(body?.includes('href="' + path + '"') && body.includes('<table>'), url)
          assert.ok(body.includes(prefix ? 'simulated' : '模拟'))
          assert.ok(body.includes('/blob/v0.6.1/evidence/quality-review/'))
          const related = article.text.match(/<section[^>]*data-related-posts[\s\S]*?<\/section>/)?.[0]
          for (const other of guides.filter(item => item !== guide)) {
            assert.ok(related?.includes(prefix + '/posts/' + other + '/'))
          }
        }
      }
    }
  }

  // 文章 Markdown 渲染与目录卡片
  const articlePage = await fetchPage(server.baseUrl, '/posts/meowstarmap-3-0/')
  assert.equal(articlePage.status, 200, '文章详情页应返回 200')
  const articleHtml = decodeHtml(articlePage.text)
  assert.ok(articleHtml.includes('class="prose"'), '文章正文应保留 .prose 容器')
  assert.ok(
    articleHtml.includes('<h2 id="为什么要重写">为什么要重写</h2>'),
    'Markdown 标题应保留原有 id 锚点，标题前缀 # 由 CSS 生成而不破坏文本'
  )
  assert.ok(
    articleHtml.includes('<strong>3.0 把相册内核和插件分开了。</strong>'),
    'Markdown 粗体等行内语法应继续正常渲染'
  )
  assert.ok(
    articleHtml.includes('<table>') && articleHtml.includes('<th>插件</th>'),
    'Markdown 表格应继续正常渲染为语义化 table'
  )
  assert.ok(
    articleHtml.includes('data-toc') &&
      articleHtml.includes('class="toc-list"') &&
      articleHtml.includes('class="toc-link"') &&
      articleHtml.includes('toc-item-top'),
    '文章目录应输出 可导航的目录结构（data-toc / toc-list / toc-link）'
  )
  assert.ok(
    articleHtml.includes('code-copy-btn') &&
      articleHtml.includes('code-block-head') &&
      articleHtml.includes('navigator.clipboard'),
    '文章页应包含代码块头部与复制按钮的渐进增强脚本'
  )
  assert.ok(
    articleHtml.includes('aria-current'),
    '文章目录脚本应通过 aria-current 标记当前章节'
  )
  assert.ok(
    articleHtml.includes('window.requestAnimationFrame') && articleHtml.includes('{ passive: true }'),
    '文章目录滚动高亮应使用 passive 滚动监听与 rAF 节流'
  )
  const proseBlockquote = cardCss.match(/\.prose blockquote\s*\{[\s\S]*?\}/)
  const proseH2Before = cardCss.match(/\.prose h2::before,\s*\.prose h3::before\s*\{[\s\S]*?\}/)
  const proseH2After = cardCss.match(/\.prose h2::after\s*\{[\s\S]*?\}/)
  const proseMarker = cardCss.match(/\.prose li::marker\s*\{[\s\S]*?\}/)
  const proseCode = cardCss.match(/\.prose code\s*\{[\s\S]*?\}/)
  const prosePre = cardCss.match(/\.prose pre\s*\{[\s\S]*?\}/)
  const proseTable = cardCss.match(/\.prose table\s*\{[\s\S]*?\}/)
  const proseImg = cardCss.match(/\.prose img,\s*\.prose video\s*\{[\s\S]*?\}/)
  assert.ok(
    proseH2Before && proseH2Before[0].includes('content: "#"') && proseH2Before[0].includes('var(--accent)'),
    'prose 标题应通过 ::before 生成主题色 # 前缀'
  )
  assert.ok(
    proseH2After && proseH2After[0].includes('height: 3px') && proseH2After[0].includes('var(--accent)'),
    'prose H2 应带主题色短下划线'
  )
  assert.ok(
    proseBlockquote &&
      proseBlockquote[0].includes('border-left: 4px solid var(--accent)') &&
      proseBlockquote[0].includes('border-radius: 0.9rem') &&
      proseBlockquote[0].includes('var(--accent-soft)') &&
      proseBlockquote[0].includes('backdrop-filter'),
    'prose 引用块应为淡粉圆角玻璃块并带 accent 左边'
  )
  assert.ok(
    proseMarker && proseMarker[0].includes('color: var(--accent)'),
    'prose 列表标记应使用 accent 主题色'
  )
  assert.ok(
    proseCode &&
      proseCode[0].includes('border-radius: 0.45rem') &&
      proseCode[0].includes('var(--accent-soft)'),
    'prose 行内 code 应使用主题浅色底和圆角'
  )
  assert.ok(
    prosePre &&
      prosePre[0].includes('border-radius: 1rem') &&
      prosePre[0].includes('overflow-x: auto') &&
      prosePre[0].includes('font-size: 0.875rem'),
    'prose 代码块应为圆角卡片并支持横向滚动'
  )
  assert.ok(
    cardCss.includes('.code-block') &&
      cardCss.includes('.code-block-head') &&
      cardCss.includes('.code-copy-btn') &&
      cardCss.includes('.code-copy-btn[data-copied="true"]'),
    '应提供代码块头部与复制按钮的玻璃样式'
  )
  assert.ok(
    proseTable &&
      proseTable[0].includes('border-radius: 0.9rem') &&
      proseTable[0].includes('overflow-x: auto') &&
      cardCss.includes('.prose thead th') &&
      cardCss.includes('.prose tbody tr:nth-child(even)') &&
      cardCss.includes('.prose tbody tr:hover'),
    'prose 表格应卡片化并带 accent 表头、斑马纹与悬停'
  )
  assert.ok(
    proseImg &&
      proseImg[0].includes('border-radius: 1rem') &&
      proseImg[0].includes('box-shadow'),
    'prose 图片应为圆角 + 细边 + 阴影'
  )
  assert.ok(
    cardCss.includes('.prose hr::after') && cardCss.includes('content: "✦"'),
    'prose 分割线应带渐变与星点装饰'
  )
  assert.ok(
    cardCss.includes('.toc-card') &&
      cardCss.includes('.toc-list') &&
      cardCss.includes('.toc-link::before') &&
      cardCss.includes('.toc-link.is-active') &&
      cardCss.includes('.toc-item-nested') &&
      cardCss.includes('.toc-link.is-active::before'),
    '文章目录卡片应包含主题色圆点、层级缩进与当前项高亮样式'
  )
  assert.ok(
    cardCss.includes('.dark .prose blockquote') &&
      cardCss.includes('.dark .prose pre') &&
      cardCss.includes('.dark .prose table') &&
      cardCss.includes('.dark .toc-link.is-active'),
    'Markdown 渲染与目录应有暗色主题覆盖'
  )
  assert.ok(
    reducedCss.includes('.toc-link') && reducedCss.includes('.code-copy-btn'),
    'prefers-reduced-motion 应禁用目录与复制按钮过渡'
  )

  assert.match(articleHtml, /<header[^>]*data-overlay-theme="dark"/, '带封面文章的导航应叠在深色遮罩上')
  assert.match(cardCss, /\.site-header\[data-overlay-theme="dark"\][^{]*\{[^}]*--brand-ink: white/, '深色遮罩上的导航应使用浅色文字')
  assert.match(cardCss, /\.post-banner-cover::after\s*\{[^}]*linear-gradient/, '封面须保留文字对比度遮罩')

  // 阅读体验增强：顶部阅读进度条、回到顶部、版权声明卡片与过期提醒
  assert.ok(
    articleHtml.includes('class="reading-progress"') &&
      articleHtml.includes('data-reading-progress') &&
      articleHtml.includes('transform: scaleX(0)'),
    '文章页应输出初始为 0 的顶部阅读进度条'
  )
  assert.ok(
    !homeHtml.includes('data-reading-progress') &&
      !homeHtml.includes('data-back-to-top') &&
      !homeHtml.includes('data-article-copyright'),
    '非文章页不应输出阅读进度条 / 回到顶部 / 版权声明'
  )
  assert.ok(
    articleHtml.includes('data-back-to-top') &&
      articleHtml.includes('aria-label="回到顶部"') &&
      articleHtml.includes('data-visible="false"') &&
      articleHtml.includes('M12 19V5') &&
      articleHtml.includes('m5 12 7-7 7 7'),
    '文章页应输出带向上箭头图标与 aria-label 的回到顶部悬浮按钮'
  )
  assert.ok(
    articleHtml.includes('data-article-copyright') &&
      articleHtml.includes('版权声明') &&
      articleHtml.includes('纤璐不会玩摄影') &&
      articleHtml.includes('喵星图 3.0：一次彻底的重写') &&
      articleHtml.includes('https://www.qianqianlulu.cn/posts/meowstarmap-3-0/') &&
      articleHtml.includes('CC BY-NC-SA 4.0') &&
      articleHtml.includes('https://creativecommons.org/licenses/by-nc-sa/4.0/') &&
      articleHtml.includes('data-copy-link="https://www.qianqianlulu.cn/posts/meowstarmap-3-0/"') &&
      articleHtml.includes('data-copied-label="已复制链接"'),
    '文章正文后应输出版权声明卡片（作者、标题、原文链接、发布日期、许可协议与复制链接）'
  )
  assert.ok(
    articleHtml.indexOf('data-article-copyright') > articleHtml.indexOf('class="prose"') &&
      articleHtml.indexOf('data-article-copyright') < articleHtml.indexOf('data-comments'),
    '版权声明应位于文章正文之后、评论区之前'
  )
  const enArticle = await fetchPage(server.baseUrl, '/en/posts/meowstarmap-3-0/')
  assert.equal(enArticle.status, 200, '英文文章详情页应返回 200')
  const enArticleHtml = decodeHtml(enArticle.text)
  for (const [html, prefix] of [[articleHtml, ''], [enArticleHtml, '/en']]) {
    assert.ok(html.includes('class="architecture"'))
    for (const figure of ['data-runtime', 'data-decoder', 'data-staging', 'data-limits']) {
      assert.ok(html.includes(figure), prefix + ' 专题缺少图解 ' + figure)
    }
    assert.match(html, /href="\/projects\/meowstarmap\/camera\.webp"[^>]+data-screenshot="camera"/)
    assert.deepEqual([...html.matchAll(/data-flow="([^"]+)"/g)].map(m => m[1]), ['scan', 'trash', 'install', 'lifecycle', 'pair'])
    assert.doesNotMatch(html, /<!-- meow:/)
    assert.equal((html.match(/name="ref-slots"/g) ?? []).length, 7)
    assert.equal((html.match(/name="ref-permissions"/g) ?? []).length, 13)
    for (const section of ['overview', 'plugins', 'changelog', 'quickstart']) {
      assert.ok(html.includes('href="' + prefix + '/tools/meowstarmap/#' + section + '"'))
    }
    for (const term of ['media.actions', 'library.delete', 'net.listen', 'ParamBox', 'MSM_TELEMETRY_DISABLED', '200 MB', '512 KiB', '600 GB']) {
      assert.ok(html.includes(term), prefix + ' 专题需保留 ' + term)
    }
    const related = html.match(/<section[^>]*data-related-posts[\s\S]*?<\/section>/)?.[0]
    assert.ok(related?.includes('href="' + prefix + '/posts/flashgaze-scoring-cli/"'))
    assert.ok(!related.includes('/posts/meowstarmap-3-0/'))
    assert.ok(html.indexOf('data-article-copyright') < html.indexOf('data-related-posts'))
    assert.ok(html.indexOf('data-related-posts') < html.indexOf('data-comments'))
  }
  assert.doesNotMatch((await fetchPage(server.baseUrl, '/posts/photography-journey/')).text, /data-related-posts/)
  assert.ok(
    enArticleHtml.includes('aria-label="Back to top"') &&
      enArticleHtml.includes('Copyright') &&
      enArticleHtml.includes('Original link') &&
      enArticleHtml.includes('licensed under CC BY-NC-SA 4.0'),
    '英文文章页应显示英文版权声明、许可与回到顶部文案'
  )
  const localArticleOutdated = isPostOutdated('2026-12-27', new Date())
  if (localArticleOutdated) {
    assert.ok(
      articleHtml.includes('data-post-outdated') && articleHtml.includes('内容可能已过时'),
      '超过 180 天的文章应在正文顶部显示过期提醒'
    )
  } else {
    assert.ok(!articleHtml.includes('data-post-outdated'), '未超过 180 天的文章不应显示过期提醒')
  }
  assert.ok(
    articleHtml.includes('data-reading-progress') &&
      articleHtml.includes('data-back-to-top') &&
      articleHtml.includes('BACK_TO_TOP_OFFSET') &&
      articleHtml.includes('scrollHeight') &&
      articleHtml.includes("window.addEventListener('scroll'") &&
      articleHtml.includes('window.scrollTo') &&
      articleHtml.includes('prefers-reduced-motion: reduce'),
    '文章页脚本应包含阅读进度计算、回到顶部显示/平滑滚动与 reduced-motion 处理'
  )
  const progressCss = cardCss.match(/\.reading-progress\s*\{[\s\S]*?\}/)
  const progressBarCss = cardCss.match(/\.reading-progress > span\s*\{[\s\S]*?\}/)
  const backToTopCss = cardCss.match(/\.back-to-top\s*\{[\s\S]*?\}/)
  assert.ok(
    progressCss &&
      progressCss[0].includes('position: fixed') &&
      progressCss[0].includes('z-index: 60') &&
      progressCss[0].includes('pointer-events: none') &&
      progressBarCss &&
      progressBarCss[0].includes('transform: scaleX(0)') &&
      progressBarCss[0].includes('linear-gradient'),
    '阅读进度条应固定顶部、不拦截交互并带 accent 渐变'
  )
  assert.ok(
    backToTopCss &&
      backToTopCss[0].includes('position: fixed') &&
      articleHtml.includes('back-to-top glass-tier2 glass-float') &&
      themeCss.includes('backdrop-filter: var(--glass-backdrop)') &&
      backToTopCss[0].includes('border-radius: 9999px') &&
      cardCss.includes('.back-to-top[data-visible="true"]') &&
      cardCss.includes('@media print'),
    '回到顶部应为毛玻璃圆钮，按可见状态切换并支持打印隐藏'
  )
  assert.ok(
    cardCss.includes('.article-copyright') &&
      cardCss.includes('.article-copyright-grid') &&
      cardCss.includes('.copyright-copy-btn') &&
      cardCss.includes('.article-outdated') &&
      cardCss.includes('.dark .article-outdated') &&
      cardCss.includes('.dark .article-copyright'),
    '版权声明与过期提醒应有亮暗两套样式'
  )
  assert.ok(
    reducedCss.includes('.reading-progress > span') &&
      reducedCss.includes('.back-to-top') &&
      reducedCss.includes('.copyright-copy-btn'),
    'prefers-reduced-motion 应禁用进度条、回到顶部与复制按钮过渡'
  )
  const uiSource = read('src/i18n/ui.ts')
  assert.ok(
    uiSource.includes('backToTop:') &&
      uiSource.includes('copyrightLicenseNote:') &&
      uiSource.includes('outdatedNotice:') &&
      uiSource.includes('linkCopied:'),
    '阅读体验增强文案应提供中英文 i18n key'
  )

  // 按下光感只用于控件，背景与全局点击均不拦截交互。
  const pressSource = read('src/components/portfolio/lib/press.ts')
  assert.match(pressSource, /prefers-reduced-motion: reduce/)
  assert.match(pressSource, /onPointerDown/)
  assert.match(pressSource, /onKeyUp/)
  assert.doesNotMatch(pressSource, /preventDefault|stopPropagation/)
  assert.match(themeCss, /\.press-glow::after\s*\{[\s\S]*?pointer-events: none/)
  assert.doesNotMatch(articleHtml, /data-click-fx/)

  const about = await fetchPage(server.baseUrl, '/about/')
  assert.equal(about.status, 200, '关于页应返回 200')
  assert.ok(!about.text.includes('data-about-journey'), '关于页不应再渲染摄影之路区块')
  assert.ok(!about.text.includes('摄影之路'), '关于页不应再出现摄影之路文案')
  const enAbout = await fetchPage(server.baseUrl, '/en/about/')
  assert.equal(enAbout.status, 200, '英文关于页应返回 200')
  const aboutHtmlDecoded = decodeHtml(about.text)
  const enAboutHtml = decodeHtml(enAbout.text)
  for (const text of [
    '我们是谁',
    '纤璐不会玩摄影',
    '本兮味的紫诏',
    '开发者 · 摄影创作者',
    '开发者 · 喵星图 3.0 插件化架构设计者',
    '兮饭一枚',
    '弘建通前架构师',
    '大规模重构',
    '国家美术学院',
    '厦门某大宗商品贸易公司',
    'AI 讲师',
    'CSDN 摆烂博主',
    '共同维护喵星图生态',
    '无限暖暖玩家',
    '星际战甲玩家',
    '永劫无间玩家',
    '在做的事',
    '全网同名：纤璐不会玩摄影',
    '项目与生态',
    '喵星图官网',
    '瞬选灵眸仓库',
    '暖暖诊所'
  ]) {
    assert.ok(aboutHtmlDecoded.includes(text), `中文关于页应包含「${text}」`)
  }
  for (const marker of [
    'data-about-hero',
    'data-about-who',
    'data-about-doing',
    'data-about-social',
    'data-about-projects'
  ]) {
    assert.ok(aboutHtmlDecoded.includes(marker), `中文关于页应包含区块 ${marker}`)
  }
  assert.ok(!aboutHtmlDecoded.includes('痕迹'), '中文关于页不应再出现旧名「痕迹」')
  assert.ok(!aboutHtmlDecoded.includes('喵星图 3.0 架构师'), '中文关于页不应再出现旧角色「喵星图 3.0 架构师」')
  assert.ok(!aboutHtmlDecoded.includes('独立创作者'), '中文关于页不应再出现「独立创作者」表述')
  assert.ok(!aboutHtmlDecoded.includes('独立开发者'), '中文关于页不应再出现「独立开发者」表述')
  assert.ok(aboutHtmlDecoded.includes('两位开发者共同维护'), '中文关于页 description 应体现两位开发者')
  assert.match(aboutHtmlDecoded, /data-overlay="false"/, '关于页使用通栏标题和统一导航')
  assert.ok(
    aboutHtmlDecoded.includes('data-person="qianlu"') && aboutHtmlDecoded.includes('data-person="henji"'),
    '中文关于页应渲染两位开发者卡片'
  )
  assert.ok(
    aboutHtmlDecoded.includes('data-about-person="qianlu"') && aboutHtmlDecoded.includes('data-about-person="henji"'),
    '中文关于页页头应包含两位人物视觉锚点'
  )
  for (const cls of [
    'card about-person-card',
    'about-link-btn',
    'about-social-link group'
  ]) {
    assert.ok(aboutHtmlDecoded.includes(cls), `关于页卡片应使用对应组件样式：${cls}`)
  }
  // 关于页与文章详情页共用通栏标题。
  for (const [label, html, title] of [
    ['中文关于页', aboutHtmlDecoded, '关于'],
    ['英文关于页', enAboutHtml, 'About']
  ]) {
    assert.match(
      html,
      /<header[^>]*class="post-banner[^"]*"[^>]*data-about-hero/,
      `${label}顶部应为通栏 post-banner 横幅`
    )
    assert.doesNotMatch(html, /post-banner-sky|post-banner-wave|post-banner-clouds/)
    assert.ok(html.includes('post-banner-title'), `${label}横幅应包含标题`)
    assert.ok(html.includes('post-banner-desc'), `${label}横幅应包含 lead 描述结构`)
    assert.match(
      html,
      new RegExp(`<h1[^>]*class="post-banner-title[^"]*"[^>]*>${title}</h1>`),
      `${label}横幅应渲染 h1 标题「${title}」`
    )
    assert.ok(
      !html.includes('about-hero-title') && !html.includes('about-hero-watermark'),
      `${label}不应残留旧 about-hero 标记`
    )
    assert.ok(!html.includes('post-pill-accent'), `${label}横幅不应再出现品牌胶囊标签`)
  }
  const aboutAvatars = [
    ['qianlu', 'https://github.com/QianQianLuLu1.png?size=200', '纤璐不会玩摄影'],
    ['henji', 'https://github.com/Utaoki-henji.png?size=200', '本兮味的紫诏']
  ]
  for (const [label, html] of [
    ['中文关于页', aboutHtmlDecoded],
    ['英文关于页', enAboutHtml]
  ]) {
    for (const [id, src, alt] of aboutAvatars) {
      const card = html.match(new RegExp(`<article[^>]*data-person="${id}"[^>]*>[\\s\\S]*?<\\/article>`))
      assert.ok(card, `${label}应包含 ${id} 人物卡`)
      const img = card[0].match(new RegExp(`<img[^>]*src="${escapeRegExp(src)}"[^>]*>`))
      assert.ok(img, `${label}人物卡应包含 GitHub 头像 ${src}`)
      assert.ok(img[0].includes(`alt="${alt}"`), `${label}头像 alt 应为「${alt}」`)
      assert.ok(img[0].includes('loading="lazy"'), `${label}头像应懒加载`)
      assert.ok(img[0].includes('decoding="async"'), `${label}头像应异步解码`)
      assert.ok(img[0].includes('referrerpolicy="no-referrer"'), `${label}头像应设置 referrerpolicy`)
      assert.ok(img[0].includes('onerror='), `${label}头像加载失败应降级为首字`)
    }
  }
  for (const text of [
    'Who we are',
    '纤璐不会玩摄影',
    '本兮味的紫诏',
    'Developer · Photographer',
    'Developer · MeowStarMap 3.0 Plugin Architecture Designer',
    '兮饭 (fan of Benxi)',
    'former architect at 弘建通 (Hongjiantong)',
    'large-scale refactors',
    'National Academy of Fine Arts',
    'Xiamen',
    'guest AI lecturer',
    'CSDN',
    'plugin architecture for MeowStarMap 3.0',
    'MeowStarMap ecosystem',
    'Infinity Nikki',
    'Warframe',
    'Naraka: Bladepoint',
    "What we're working on",
    'Projects & Ecosystem',
    'MeowStarMap Website',
    'FlashGaze Repository',
    'Nikki Doctor'
  ]) {
    assert.ok(enAboutHtml.includes(text), `英文关于页应包含「${text}」`)
  }
  assert.ok(!enAboutHtml.includes('The Photography Journey'), '英文关于页不应再出现摄影之路文案')
  assert.ok(!enAboutHtml.includes('痕迹'), '英文关于页不应再出现旧名「痕迹」')
  assert.ok(!enAboutHtml.includes('MeowStarMap 3.0 Architect'), '英文关于页不应再出现旧角色')
  assert.ok(
    !enAboutHtml.includes('Independent Creator') && !enAboutHtml.includes('independent creator'),
    '英文关于页不应再出现 independent creator 表述'
  )
  assert.ok(enAboutHtml.includes('two developers'), '英文关于页 description 应体现两位开发者')
  for (const [label, html] of [
    ['中文关于页', aboutHtmlDecoded],
    ['英文关于页', enAboutHtml]
  ]) {
    for (const href of [
      'https://github.com/QianQianLuLu1',
      'https://github.com/Utaoki-henji',
      'https://www.utaoki.online',
      'https://meow.qianqianlulu.cn',
      'https://github.com/QianQianLuLu1/FlashGaze'
    ]) {
      const anchor = html.match(new RegExp(`<a[^>]*href="${escapeRegExp(href)}"[^>]*>[\\s\\S]*?<\\/a>`))
      assert.ok(anchor, `${label}应包含链接 ${href}`)
      assert.ok(anchor[0].includes('target="_blank"'), `${label} ${href} 应在新标签页打开`)
      assert.ok(
        anchor[0].includes('rel="noopener noreferrer"'),
        `${label} ${href} 应设置 rel="noopener noreferrer"`
      )
    }
    assert.ok(html.includes('GitHub'), `${label}应显示 GitHub 链接文案`)
  }
  assert.ok(
    aboutHtmlDecoded.includes('个人站') && enAboutHtml.includes('Website'),
    '本兮味的紫诏个人站链接应使用对应语言文案'
  )

  const ldBlocksOf = (html) =>
    [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]))
  const aboutLdBlocks = ldBlocksOf(about.text)
  const aboutPageLd = aboutLdBlocks.find((item) => item['@type'] === 'AboutPage')
  assert.ok(aboutPageLd, '关于页应输出 AboutPage JSON-LD')
  assert.ok(Array.isArray(aboutPageLd.mainEntity) && aboutPageLd.mainEntity.length === 2, 'AboutPage.mainEntity 应引用两位开发者')
  const aboutHenjiLd = aboutLdBlocks.find((item) => item['@type'] === 'Person' && item.name === '本兮味的紫诏')
  assert.ok(aboutHenjiLd, '关于页 JSON-LD 应包含本兮味的紫诏 Person')
  assert.ok(
    aboutHenjiLd.jobTitle.includes('喵星图 3.0 插件化架构设计者'),
    '本兮味的紫诏 jobTitle 应体现喵星图 3.0 插件化架构设计者'
  )
  const henjiAlternate = Array.isArray(aboutHenjiLd.alternateName)
    ? aboutHenjiLd.alternateName
    : [aboutHenjiLd.alternateName]
  assert.ok(henjiAlternate.includes('Utaoki-henji'), '本兮味的紫诏 alternateName 应保留 Utaoki-henji')
  assert.ok(
    aboutHenjiLd.sameAs.includes('https://github.com/Utaoki-henji') &&
      aboutHenjiLd.sameAs.includes('https://www.utaoki.online'),
    '本兮味的紫诏 Person 应包含 GitHub 与个人站'
  )
  const aboutQianluLd = aboutLdBlocks.find(
    (item) => item['@type'] === 'Person' && typeof item.jobTitle === 'string' && item.jobTitle.includes('摄影创作者')
  )
  assert.ok(aboutQianluLd, '关于页 JSON-LD 应包含纤璐 Person 与新角色「开发者 · 摄影创作者」')
  assert.ok(!aboutQianluLd.jobTitle.includes('独立'), '纤璐 jobTitle 不应包含「独立」')
  const enAboutLdBlocks = ldBlocksOf(enAbout.text)
  const enAboutHenjiLd = enAboutLdBlocks.find((item) => item['@type'] === 'Person' && item.name === '本兮味的紫诏')
  assert.ok(
    enAboutHenjiLd?.jobTitle?.includes('MeowStarMap 3.0 Plugin Architecture Designer'),
    '英文关于页 JSON-LD 应包含英文插件化架构设计者角色'
  )
  const enAboutQianluLd = enAboutLdBlocks.find(
    (item) => item['@type'] === 'Person' && typeof item.jobTitle === 'string' && item.jobTitle.includes('Photographer')
  )
  assert.ok(enAboutQianluLd, '英文关于页 JSON-LD 应包含纤璐 Person 与新角色 Developer · Photographer')
  assert.ok(!enAboutQianluLd.jobTitle.includes('Independent'), '英文纤璐 jobTitle 不应包含 Independent')

  // 页脚 ICP 备案：中英文与各页面页脚都显示备案号并链接工信部备案系统
  for (const path of ['/', '/en/', '/links/', '/en/links/', '/gallery/', '/about/', '/definitely-missing/']) {
    const pageHtml = decodeHtml((await fetchPage(server.baseUrl, path)).text)
    const icpAnchor = pageHtml.match(/<a[^>]*href="https:\/\/beian\.miit\.gov\.cn\/"[^>]*>[\s\S]*?<\/a>/)
    assert.ok(icpAnchor, `${path} 页脚应包含 ICP 备案链接`)
    assert.ok(icpAnchor[0].includes('晋ICP备2025053470号-4'), `${path} 页脚应显示 ICP 备案号`)
    assert.ok(icpAnchor[0].includes('target="_blank"'), `${path} ICP 链接应在新标签页打开`)
    assert.ok(icpAnchor[0].includes('rel="noopener noreferrer"'), `${path} ICP 链接应设置 rel="noopener noreferrer"`)
  }

  // 动态 sitemap / robots / llms / rss
  const sitemapIndex = await fetchPage(server.baseUrl, '/sitemap-index.xml')
  assert.equal(sitemapIndex.status, 200, 'sitemap-index 应返回 200')
  assert.ok(sitemapIndex.text.includes('https://www.qianqianlulu.cn/sitemap-0.xml'), 'sitemap-index 应指向 sitemap-0.xml')

  const sitemap = await fetchPage(server.baseUrl, '/sitemap-0.xml')
  assert.equal(sitemap.status, 200, 'sitemap-0 应返回 200')
  const sitemapText = sitemap.text
  assert.ok(sitemapText.includes('https://www.qianqianlulu.cn/posts/meowstarmap-3-0/'), 'sitemap 应包含文章绝对 URL')
  assert.ok(sitemapText.includes('https://www.qianqianlulu.cn/tools/meowstarmap/'), 'sitemap 应包含工具绝对 URL')
  assert.ok(sitemapText.includes('https://www.qianqianlulu.cn/tags/%E6%91%84%E5%BD%B1/'), 'sitemap 应正确编码中文标签 URL')
  assert.ok(sitemapText.includes('https://www.qianqianlulu.cn/categories/%E5%BC%80%E6%BA%90%E5%B7%A5%E5%85%B7/'), 'sitemap 应正确编码中文分类 URL')
  assert.ok(sitemapText.includes('<lastmod>'), 'sitemap 应包含文章/工具 lastmod')
  for (const path of ['/posts/meowstarmap-3-0/', '/tools/meowstarmap/', '/tags/%E6%91%84%E5%BD%B1/']) {
    const page = await fetchPage(server.baseUrl, path)
    assert.equal(page.status, 200, `sitemap 中的地址 ${path} 应可访问`)
  }

  const robots = await fetchPage(server.baseUrl, '/robots.txt')
  assert.equal(robots.status, 200, 'robots.txt 应返回 200')
  assert.ok(robots.text.includes('Sitemap: https://www.qianqianlulu.cn/sitemap-index.xml'), 'robots.txt 应指向 sitemap-index.xml')

  const xmlParser = new XMLParser({ parseTagValue: false })
  const feedItems = (xml) => {
    const parsed = xmlParser.parse(xml)
    const channel = parsed?.rss?.channel
    assert.ok(channel, 'RSS 应为可解析的 XML 并包含 channel')
    if (!channel.item) return []
    return Array.isArray(channel.item) ? channel.item : [channel.item]
  }

  const rss = await fetchPage(server.baseUrl, '/rss.xml')
  assert.equal(rss.status, 200, 'RSS 应返回 200')
  assert.ok(rss.text.includes('<rss'), 'RSS 应返回 RSS XML')
  assert.ok(!rss.text.includes('content:encoded'), 'RSS 不应输出 content:encoded 正文全文')
  assert.ok(!rss.text.includes('为什么要重写'), 'RSS 不应包含文章正文全文')
  const zhFeedItems = feedItems(rss.text)
  assert.ok(zhFeedItems.length >= 2, 'RSS 应包含文章与友链条目')
  const zhArticleItem = zhFeedItems.find((item) => item.title === '喵星图 3.0：一次彻底的重写')
  assert.ok(zhArticleItem, 'RSS 应包含中文文章条目')
  const meowSummary = lang => read('src/content/posts/meowstarmap-3-0-' + lang + '.md')
    .match(/^description: '(.+)'\r?$/m)[1]
  assert.equal(zhArticleItem.description, meowSummary('zh'), 'RSS 应同步中文专题摘要')
  assert.ok(Array.isArray(zhArticleItem.category) && zhArticleItem.category.includes('喵星图'), 'RSS 文章条目应保留分类/标签')
  const zhFriendItem = zhFeedItems.at(-1)
  assert.equal(zhFriendItem.title, '友情链接', 'RSS 末尾应追加中文友情链接条目')
  assert.equal(zhFriendItem.link, 'https://www.qianqianlulu.cn/links/', '友情链接条目应指向 /links/')
  const zhFriendsDescription = String(zhFriendItem.description)
  assert.ok(zhFriendsDescription.includes('还没有友链'), '离线无友链时条目应显示空状态文案')

  const enRss = await fetchPage(server.baseUrl, '/en/rss.xml')
  assert.equal(enRss.status, 200, '英文 RSS 应返回 200')
  assert.ok(!enRss.text.includes('content:encoded'), '英文 RSS 不应输出 content:encoded 正文全文')
  assert.ok(!enRss.text.includes('People often ask how I got into photography.'), '英文 RSS 不应包含英文正文全文')
  const enFeedItems = feedItems(enRss.text)
  assert.equal(enFeedItems.find(item => item.link.endsWith('/en/posts/meowstarmap-3-0/'))?.description,
    meowSummary('en'), 'RSS 应同步英文专题摘要')
  const enArticleItem = enFeedItems.find((item) => item.title === 'The Photography Journey: From Gear to Style')
  assert.ok(enArticleItem, '英文 RSS 应包含英文文章条目')
  assert.ok(String(enArticleItem.description).length > 0, '英文 RSS 文章条目应保留摘要 description')
  const enFriendItem = enFeedItems.at(-1)
  assert.equal(enFriendItem.title, 'Friends', '英文 RSS 末尾应追加 Friends 条目')
  assert.equal(enFriendItem.link, 'https://www.qianqianlulu.cn/en/links/', '英文友情链接条目应指向 /en/links/')
  const enFriendsDescription = String(enFriendItem.description)
  assert.ok(enFriendsDescription.includes('No links yet'), '英文离线无友链时条目应显示空状态文案')

  const llms = await fetchPage(server.baseUrl, '/llms.txt')
  assert.equal(llms.status, 200, 'llms.txt 应返回 200')
  assert.ok(llms.text.includes('# 纤璐不会玩摄影'), 'llms.txt 应包含站点标题')
  for (const link of SOCIAL_LINKS) assert.ok(llms.text.includes(link.url), 'llms.txt 缺少 ' + link.id)

  const index = JSON.parse((await fetchPage(server.baseUrl, '/search-index.json')).text)
  for (const [prefix, lang, category, feed] of [
    ['', 'zh', '计算机科普', zhFeedItems], ['/en', 'en', 'Computer Guides', enFeedItems]
  ]) {
    const toolPath = prefix + '/tools/nikki-doctor/'
    assert.ok(llms.text.includes(toolPath) && sitemapText.includes(toolPath))
    for (const path of ['/posts/', '/guestbook/']) {
      assert.ok(llms.text.includes('https://www.qianqianlulu.cn' + prefix + path + ')'), 'llms.txt 缺少 ' + prefix + path)
    }
    const html = prefix ? enAbout.text : about.text
    const website = ldBlocksOf(html).find(item => item['@type'] === 'WebSite')
    assert.equal(website?.description, ui[lang].siteDescription)
    const projects = html.match(/<a\b[^>]*data-about-project="[^"]+"[^>]*>/g) ?? []
    assert.equal(projects.length, 3)
    for (const [slug, href] of [
      ['meowstarmap', 'https://meow.qianqianlulu.cn'],
      ['flashgaze', 'https://github.com/QianQianLuLu1/FlashGaze'],
      ['nikki-doctor', toolPath]
    ]) {
      const link = projects.find(tag => tag.includes('data-about-project="' + slug + '"'))
      assert.ok(link?.includes('href="' + href + '"'), lang + ' 关于页项目应指向 ' + href)
    }
    assert.match(html, /data-site-guide\b/)
    const links = html.match(/<a\b[^>]*data-guide="[^"]+"[^>]*>/g) ?? []
    assert.equal(links.length, 3)
    const latestGuide = index.find(item => item.lang === lang && item.category === category)
    assert.ok(latestGuide && decodeHtml(html).includes(latestGuide.title), '导览应显示当前语言的最新科普标题')
    for (const [kind, href] of [
      ['photo', prefix + '/posts/photography-journey/'], ['post', latestGuide.url], ['tools', prefix + '/tools/']
    ]) {
      const link = links.find(tag => tag.includes('data-guide="' + kind + '"'))
      assert.ok(link?.includes('href="' + href + '"'), lang + ' 关于页导览应指向 ' + href)
    }
    const categoryPath = prefix + '/categories/' + encodeURIComponent(category) + '/'
    const archive = await fetchPage(server.baseUrl, categoryPath)
    assert.equal(archive.status, 200)
    for (const slug of ['nikki-pc-troubleshooting', 'nikki-graphics-settings', 'nikki-shader-cache']) {
      const path = prefix + '/posts/' + slug + '/'
      const entries = index.filter(item => item.url === path)
      assert.equal(entries.length, 1)
      assert.equal(entries[0].category, category)
      assert.equal(entries[0].lang, lang)
      assert.ok(archive.text.includes('href="' + path + '"'))
      assert.ok(sitemapText.includes('<loc>https://www.qianqianlulu.cn' + path + '</loc>'))
      assert.deepEqual(feed.filter(item => item.link === 'https://www.qianqianlulu.cn' + path)
        .map(item => item.title), [entries[0].title])
    }
  }

  // 404 与 noindex、无 canonical/hreflang
  const missing = await fetchPage(server.baseUrl, '/definitely-missing/')
  assert.equal(missing.status, 404, '未知路径应返回 HTTP 404')
  assert.ok(missing.text.includes('页面不存在'), '404 应渲染 404 页面')
  assert.ok(missing.text.includes('noindex'), '404 应包含 noindex')
  assert.ok(!missing.text.includes('rel="canonical"'), '404 不应输出 canonical')
  assert.ok(!/<link[^>]*rel="alternate"[^>]*hreflang=/.test(missing.text), '404 不应输出 hreflang alternate')

  const enMissing = await fetchPage(server.baseUrl, '/en/definitely-missing/')
  assert.equal(enMissing.status, 404, '英文未知路径应返回 HTTP 404')
  assert.ok(enMissing.text.includes('<html lang="en"'), '英文 404 应使用英文布局')
  assert.ok(enMissing.text.includes('noindex'), '英文 404 应包含 noindex')
  assert.ok(!enMissing.text.includes('rel="canonical"'), '英文 404 不应输出 canonical')
  assert.ok(
    !/<link[^>]*rel="alternate"[^>]*hreflang=/.test(enMissing.text),
    '英文 404 不应输出 hreflang alternate'
  )

  // sitemap 不包含 404 与端点，覆盖中英文页面与 lastmod
  assert.ok(!sitemapText.includes('/404/'), 'sitemap 不应包含 404 页面')
  assert.ok(!sitemapText.includes('/rss.xml'), 'sitemap 不应包含 RSS 端点')
  assert.ok(sitemapText.includes('https://www.qianqianlulu.cn/en/'), 'sitemap 应包含英文首页')
  assert.ok(sitemapText.includes('https://www.qianqianlulu.cn/en/posts/'), 'sitemap 应包含英文文章列表')
  assert.ok(sitemapText.includes('https://www.qianqianlulu.cn/en/tools/meowstarmap/'), 'sitemap 应包含英文工具页')
  assert.ok(sitemapText.includes('https://www.qianqianlulu.cn/links/'), 'sitemap 应包含友情链接页')
  assert.match(sitemapText, /<loc>https:\/\/www\.qianqianlulu\.cn\/posts\/meowstarmap-3-0\/<\/loc>\s*<lastmod>/, 'sitemap 文章应带 lastmod')

  // 尾斜杠规范化与静态资源/端点例外
  const noSlash = await fetchPage(server.baseUrl, '/about')
  assert.equal(noSlash.status, 301, '无尾斜杠页面应 301')
  assert.equal(noSlash.headers.get('location'), '/about/', '无尾斜杠页面应 301 到带斜杠 URL')
  const noSlashQuery = await fetchPage(server.baseUrl, '/about?from=test')
  assert.equal(noSlashQuery.status, 301, '带查询参数的无尾斜杠页面应 301')
  assert.equal(noSlashQuery.headers.get('location'), '/about/?from=test', '301 应保留查询参数')
  for (const [from, to] of [
    ['/en', '/en/'],
    ['/en/about?x=1&y=2', '/en/about/?x=1&y=2'],
    ['/tags/%E6%91%84%E5%BD%B1', '/tags/%E6%91%84%E5%BD%B1/'],
    ['/categories/%E5%BC%80%E6%BA%90%E5%B7%A5%E5%85%B7', '/categories/%E5%BC%80%E6%BA%90%E5%B7%A5%E5%85%B7/']
  ]) {
    const redirected = await fetchPage(server.baseUrl, from)
    assert.equal(redirected.status, 301, `${from} 应 301`)
    assert.equal(redirected.headers.get('location'), to, `${from} 应重定向到 ${to}`)
  }

  const projectAsset = await fetchPage(server.baseUrl, '/projects/nikki-cover.webp')
  assert.equal(projectAsset.status, 200, 'projects 静态资源不应被尾斜杠重定向')
  assert.equal((await fetchPage(server.baseUrl, '/favicon.svg')).status, 200, 'favicon 不应被重定向')
  assert.equal((await fetchPage(server.baseUrl, '/rss.xml')).status, 200, 'rss 端点不应被重定向')
  for (const bgPath of ['/bg/day.webp', '/bg/night.webp', '/projects/nikki-doctor-cover.webp']) {
    const bgRes = await fetch(`${server.baseUrl}${bgPath}`, { redirect: 'manual' })
    assert.equal(bgRes.status, 200, `${bgPath} 背景图应直接返回 200，不被尾斜杠中间件 301 或 404`)
    assert.equal(bgRes.headers.get('location'), null, `${bgPath} 不应返回 301 重定向`)
    assert.match(bgRes.headers.get('content-type') ?? '', /^image\/webp\b/i, `${bgPath} 应返回 image/webp`)
    const bgBytes = Buffer.from(await bgRes.arrayBuffer())
    assert.ok(bgBytes.byteLength > 1024, `${bgPath} 应有实际图片内容`)
    assert.ok(
      bgBytes.subarray(0, 4).toString('ascii') === 'RIFF' && bgBytes.subarray(8, 12).toString('ascii') === 'WEBP',
      `${bgPath} 应为合法 WebP 文件`
    )
  }

  const assetMatch = home.text.match(/\/_astro\/[^"']+\.(?:css|js)/)
  assert.ok(assetMatch, '首页应引用 _astro 哈希资源')
  const asset = await fetchPage(server.baseUrl, assetMatch[0])
  assert.equal(asset.status, 200, '_astro 资源应可访问')
  assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable', '_astro 资源应设置 immutable 缓存')
} finally {
  await server.stop()
}

console.log('[acceptance] 通过：SSR 页面、404、尾斜杠规范化、canonical/hreflang、动态 sitemap/RSS/robots/llms 与缓存头正常')
