import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fetchPage, startSsrServer } from './lib/ssr-server.mjs'
import { XMLParser } from 'fast-xml-parser'
import { SOCIAL_LINKS } from '../src/data/social.ts'
import { isPostOutdated } from '../src/lib/article.ts'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const distDir = join(root, 'dist')
const srcDir = join(root, 'src')
const removedEndpoint = '/api/site/settings'
const textExtensions = new Set(['.html', '.js', '.mjs', '.css', '.xml', '.txt', '.json', '.svg', '.map', '.ts', '.astro', '.md'])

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
  assert.ok(homeHtml.includes('在搭配师的世界里，顺手把计算机调教明白'), '中文首页应包含默认标语')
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
    decodeHtml(enHome.text).includes("In a stylist's world, getting computers to behave along the way"),
    '英文首页应包含 i18n 默认标语'
  )
  assert.ok(enHome.text.includes('<link rel="canonical" href="https://www.qianqianlulu.cn/en/">'), '英文首页应含英文 canonical')
  assert.ok(enHome.text.includes('Site Info') && enHome.text.includes('Running for'), '英文首页应使用英文站点信息文案')

  // Hero 打字机：无 JS/初始 HTML 含全文，sr-only + aria-hidden，声明 reduced-motion；中英文页面一致
  const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  for (const [label, html, tagline] of [
    ['中文首页', homeHtml, '在搭配师的世界里，顺手把计算机调教明白'],
    ['英文首页', decodeHtml(enHome.text), "In a stylist's world, getting computers to behave along the way"]
  ]) {
    assert.ok(html.includes('data-typewriter'), `${label}应包含 Hero 打字机容器`)
    assert.match(
      html,
      new RegExp(`<span[^>]*class="sr-only"[^>]*>${escapeRegExp(tagline)}</span>`),
      `${label}初始 HTML 应含 sr-only 完整标语`
    )
    assert.ok(html.includes('aria-hidden="true"'), `${label}打字机动画容器应 aria-hidden`)
    assert.ok(html.includes('data-typewriter-output'), `${label}应含打字机输出节点`)
    assert.ok(html.includes('prefers-reduced-motion'), `${label}脚本应尊重 reduce 动效设置`)
    // 循环播放：打完停留 -> 回删 -> 重播，光标持续闪烁不淡出，页面隐藏暂停
    assert.ok(!html.includes('data-done'), `${label}打字机光标不应再播完淡出`)
    assert.ok(html.includes("phase = 'deleting'"), `${label}打字机脚本应包含回删阶段`)
    assert.ok(html.includes('HOLD_DELAY = 3000'), `${label}打字机脚本应在两行打完后停留约 3 秒`)
    assert.ok(html.includes('RESTART_DELAY = 600'), `${label}打字机脚本应在删空后停顿再重新播放`)
    assert.ok(html.includes('visibilitychange'), `${label}打字机脚本应在页面隐藏时暂停定时器`)
  }

  // Hero CTA：两个站外入口按钮，新标签页打开并带 noopener noreferrer，旧站内按钮文案不再出现
  const enHomeHtml = decodeHtml(enHome.text)
  for (const { label, html, items, oldTexts } of [
    {
      label: '中文首页',
      html: homeHtml,
      items: [
        { href: 'https://meow.qianqianlulu.cn', text: '喵星图官网', cls: 'hero-btn-primary' },
        { href: 'https://github.com/QianQianLuLu1/FlashGaze', text: '瞬选灵眸仓库', cls: 'hero-btn-ghost' }
      ],
      oldTexts: ['阅读最新文章', '查看摄影作品', '浏览开源工具']
    },
    {
      label: '英文首页',
      html: enHomeHtml,
      items: [
        { href: 'https://meow.qianqianlulu.cn', text: 'MeowStarMap Website', cls: 'hero-btn-primary' },
        { href: 'https://github.com/QianQianLuLu1/FlashGaze', text: 'FlashGaze Repository', cls: 'hero-btn-ghost' }
      ],
      oldTexts: ['Read the latest posts', 'View my photography', 'Browse open-source tools']
    }
  ]) {
    for (const item of items) {
      const anchor = html.match(
        new RegExp(`<a[^>]*href="${escapeRegExp(item.href)}"[^>]*class="${item.cls}[^"]*"[^>]*>[\\s\\S]*?<\\/a>`)
      )
      assert.ok(anchor, `${label} Hero 应包含指向 ${item.href} 的 ${item.cls} 按钮`)
      assert.ok(anchor[0].includes('target="_blank"'), `${label} ${item.text} 应在新标签页打开`)
      assert.ok(
        anchor[0].includes('rel="noopener noreferrer"'),
        `${label} ${item.text} 应设置 rel="noopener noreferrer"`
      )
      assert.ok(anchor[0].includes(item.text), `${label} 按钮应显示文案「${item.text}」`)
      if (item.cls === 'hero-btn-primary') {
        assert.ok(anchor[0].includes('→'), `${label} 主按钮应保留 →`)
      }
    }
    for (const oldText of oldTexts) {
      assert.ok(!html.includes(oldText), `${label} Hero 不应再出现旧按钮文案「${oldText}」`)
    }
  }

  // Hero 社交入口：5 个纯图标外链位于 CTA 按钮之前，新标签页打开，含 aria-label/title 与内联 svg
  const heroSocialLabels = {
    zh: { douyin: '抖音', bilibili: '哔哩哔哩', xiaohongshu: '小红书', qq: 'QQ', github: 'GitHub' },
    en: { douyin: 'Douyin', bilibili: 'Bilibili', xiaohongshu: 'Xiaohongshu', qq: 'QQ', github: 'GitHub' }
  }
  assert.equal(SOCIAL_LINKS.length, 5, 'Hero 社交入口应覆盖 5 个平台')
  for (const [label, html, lang] of [
    ['中文首页', homeHtml, 'zh'],
    ['英文首页', enHomeHtml, 'en']
  ]) {
    const navMatch = html.match(/<nav[^>]*data-hero-social[^>]*>[\s\S]*?<\/nav>/)
    assert.ok(navMatch, `${label}应包含 Hero 社交入口容器`)
    const visibleText = decodeHtml(navMatch[0].replace(/<[^>]+>/g, '')).trim()
    assert.equal(visibleText, '', `${label} Hero 社交入口应只显示图标，不出现可见文字`)
    const ctaIndex = html.indexOf('https://meow.qianqianlulu.cn')
    assert.ok(ctaIndex > 0, `${label}应包含 Hero 主按钮`)
    let socialIndex = -1
    for (const link of SOCIAL_LINKS) {
      const anchor = html.match(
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
      const index = html.indexOf(anchor[0])
      assert.ok(index > 0 && index < ctaIndex, `${label} ${link.id} 社交入口应位于 CTA 按钮之前`)
      socialIndex = Math.max(socialIndex, index)
    }
    assert.ok(socialIndex < ctaIndex, `${label} 社交入口整行应位于 CTA 按钮之前`)
  }

  // Hero 日/夜主题与动效氛围：日间明媚壁纸 / 夜间暮色星月，多层云、极光、粒子、HUD 光环与指针视差
  assert.ok(homeHtml.includes('data-hero'), '首页应包含 Hero 视差容器')
  assert.ok(homeHtml.includes('hero-sun'), '日间 Hero 应包含太阳光晕层')
  assert.ok(homeHtml.includes('hero-aurora'), 'Hero 应包含极光 / 光束层')
  assert.ok(
    homeHtml.includes('hero-cloud-band-a') && homeHtml.includes('hero-cloud-band-b'),
    'Hero 应包含多层漂移云带'
  )
  assert.ok(homeHtml.includes('hero-particles') && homeHtml.includes('hero-particle'), 'Hero 应包含漂浮粒子 / 星屑')
  assert.ok(
    (homeHtml.match(/class="hero-particle"/g) || []).length >= 10,
    'Hero 应包含至少 10 个漂浮粒子 / 星屑'
  )
  assert.ok(homeHtml.includes('hero-ring-c'), 'Hero 应包含 HUD 轨道光环层')
  assert.ok(homeHtml.includes('data-hero-layer'), 'Hero 各层应标记视差层级')
  assert.ok(homeHtml.includes('data-overlay-theme="light"'), '首页 Header 应使用日间亮底叠加主题')
  assert.ok(homeHtml.includes('全网同名') || homeHtml.includes('Same name everywhere'), 'Hero 应保留 badge 内容')
  assert.ok(homeHtml.includes('向下滚动') || homeHtml.includes('Scroll down'), 'Hero 应保留底部滚动提示')

  const heroCss = read('src/styles/global.css')
  const daySky = heroCss.match(/\.hero-sky\s*\{[\s\S]*?\}/)
  const darkSky = heroCss.match(/\.dark \.hero-sky\s*\{[\s\S]*?\}/)
  assert.ok(daySky && darkSky && daySky[0] !== darkSky[0], '日间默认与夜间 .dark 天空样式应存在且不同')
  assert.ok(daySky[0].includes('#6fb3ff'), '日间 Hero 天空应使用明亮晴空渐变')
  assert.ok(darkSky[0].includes('#1e1740'), '夜间 Hero 天空应保留暮色渐变')
  assert.ok(
    heroCss.includes('.dark .hero-sun') && heroCss.includes('.dark .hero-moon') && heroCss.includes('.dark .hero-stars'),
    '太阳 / 月亮 / 星星应做日间与夜间主题差异'
  )
  assert.ok(
    heroCss.includes('.site-header[data-overlay="true"][data-overlay-theme="light"][data-scrolled="false"]') &&
      heroCss.includes('.dark .site-header[data-overlay="true"][data-overlay-theme="light"][data-scrolled="false"]'),
    'Header 应适配日间亮底 Hero 与夜间切换'
  )
  for (const key of [
    'hero-glow-breathe',
    'hero-aurora-sweep',
    'hero-aurora-spin',
    'hero-cloud-drift-a',
    'hero-cloud-drift-b',
    'hero-cloud-sway',
    'hero-sun-breathe',
    'hero-particle-float',
    'hero-ring-c'
  ]) {
    assert.ok(heroCss.includes(key), `Hero 应包含动效 ${key}`)
  }
  const heroReduced = heroCss.match(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\n\}/)
  assert.ok(heroReduced, '应存在 prefers-reduced-motion 规则')
  for (const cls of ['.hero-glow', '.hero-aurora', '.hero-cloud-band', '.hero-particle', '.hero-ring-c', '.hero-sun-halo']) {
    assert.ok(heroReduced[0].includes(cls), `prefers-reduced-motion 应覆盖 ${cls}`)
  }
  assert.ok(homeHtml.includes("querySelector('[data-hero]')"), 'Hero 视差应定位 data-hero 容器')
  assert.ok(homeHtml.includes('heroLayers'), 'Hero 视差应复用全局指针脚本统一调度')
  assert.ok(
    homeHtml.includes("setProperty('--hero-tx'") && homeHtml.includes("setProperty('--hero-ty'"),
    'Hero 视差应通过 CSS 变量平移各层'
  )

  // 全站内容区装饰背景层：固定底层、不拦截交互，日/夜两套 + 轻量动画 + reduced-motion
  assert.ok(
    homeHtml.includes('class="site-bg" aria-hidden="true"'),
    '全站应包含 aria-hidden 的固定装饰背景层'
  )
  assert.ok(homeHtml.includes('site-bg-grid'), '背景应包含科技网格 / 点阵层')
  assert.ok(
    homeHtml.includes('site-bg-hills') &&
      homeHtml.includes('site-bg-aurora-curtain-a') &&
      homeHtml.includes('site-bg-aurora-curtain-b'),
    '背景应包含远景山丘 / 云海与极光帘幕层'
  )
  assert.ok(homeHtml.includes('site-bg-aurora'), '背景应包含柔焦极光 / 流光带')
  assert.ok(
    homeHtml.includes('site-bg-ribbon-a') &&
      homeHtml.includes('site-bg-ribbon-b') &&
      homeHtml.includes('id="site-ribbon-a"') &&
      homeHtml.includes('id="site-ribbon-b"'),
    '背景应包含液态玻璃丝带（SVG 渐变 + 白色高光边）'
  )
  assert.ok(
    homeHtml.includes('site-bg-filament-a') && homeHtml.includes('id="site-filament-grad"'),
    '背景应包含液态玻璃流光细丝'
  )
  assert.ok(!homeHtml.includes('site-bg-orb'), '背景不应再出现巨大 orb 光球 / 气泡')
  assert.ok(!homeHtml.includes('site-bg-bokeh'), '背景不应再出现大块 bokeh 光斑')
  assert.ok(!homeHtml.includes('site-bg-cloud'), '背景不应再出现大团云球')
  assert.ok(homeHtml.includes('site-bg-sheen'), '背景应包含珠光 / 虹彩斜向光带')
  assert.ok(homeHtml.includes('site-bg-vignette'), '背景应包含轻微暗角')
  assert.ok(homeHtml.includes('site-bg-noise'), '背景应包含细微噪点 / 颗粒 overlay')
  assert.ok(
    homeHtml.includes('site-bg-rings-a') && homeHtml.includes('site-bg-rings-b'),
    '背景应包含同心圆 / 星轨线条层'
  )
  assert.ok(
    (homeHtml.match(/class="site-bg-star"/g) || []).length >= 10,
    '背景应包含稀疏星屑 / 光点'
  )
  assert.ok(
    (homeHtml.match(/data-bg-depth="/g) || []).length >= 8,
    '背景各层应标记 data-bg-depth 视差深度'
  )
  const siteBgRule = heroCss.match(/\.site-bg\s*\{[\s\S]*?\}/)
  const darkSiteBgRule = heroCss.match(/\.dark \.site-bg\s*\{[\s\S]*?\}/)
  assert.ok(
    siteBgRule && darkSiteBgRule && siteBgRule[0] !== darkSiteBgRule[0],
    '日间默认与 .dark 背景规则应存在且不同'
  )
  assert.ok(
    siteBgRule[0].includes('position: fixed') &&
      siteBgRule[0].includes('pointer-events: none') &&
      siteBgRule[0].includes('z-index: 0'),
    '背景层应固定底层且不拦截交互'
  )
  assert.ok(
    siteBgRule[0].includes('linear-gradient(180deg, #ffffff 0%, #fdfdff') &&
      siteBgRule[0].includes('rgb(246 249 255') &&
      siteBgRule[0].includes('rgb(248 246 255') &&
      siteBgRule[0].includes('--site-ribbon-1: #e8f0ff') &&
      siteBgRule[0].includes('--site-ribbon-2: #f6ecff') &&
      siteBgRule[0].includes('--site-ribbon-3: #e8f6f2'),
    '日间背景应为干净白底 + 极淡珍珠冷光，丝带变量改为极浅珍珠冷白'
  )
  assert.ok(
    !/rgb\(\s*(255 214 238|198 232 255|205 247 239|221 208 255|255 246 232|255 224 198)/.test(siteBgRule[0]) &&
      !siteBgRule[0].includes('#f7fbff') &&
      !siteBgRule[0].includes('#fdf2fa') &&
      !siteBgRule[0].includes('#f1fbf7'),
    '日间背景不应保留大面积粉蓝紫 / 桃橙彩色渐变铺色'
  )
  assert.ok(
    siteBgRule[0].includes('--site-ribbon-1') && darkSiteBgRule[0].includes('--site-ribbon-1'),
    '日 / 夜背景应分别定义液态玻璃丝带彩色变量'
  )
  assert.ok(darkSiteBgRule[0].includes('#100d22'), '夜间背景应保持深紫靛蓝星夜基调')
  assert.ok(
    heroCss.includes('.dark .site-bg-grid') &&
      heroCss.includes('.dark .site-bg-aurora') &&
      heroCss.includes('.dark .site-bg-aurora-curtain-a') &&
      heroCss.includes('.dark .site-bg-hills') &&
      heroCss.includes('.dark .site-bg-ribbon-a') &&
      heroCss.includes('.dark .site-bg-ribbon-b') &&
      heroCss.includes('.dark .site-bg-filament') &&
      heroCss.includes('.dark .site-bg-sheen') &&
      heroCss.includes('.dark .site-bg-vignette') &&
      heroCss.includes('.dark .site-bg-star') &&
      heroCss.includes('.dark .site-bg-noise'),
    '背景网格、极光、帘幕、山丘、丝带、流光、珠光带、暗角、星屑与噪点应有夜间配色覆盖'
  )
  assert.ok(
    !heroCss.includes('.site-bg-orb') && !heroCss.includes('.site-bg-bokeh'),
    '背景 CSS 不应残留巨大光球 / bokeh 样式'
  )
  assert.ok(
    heroCss.includes('feTurbulence') && heroCss.includes("url(\"data:image/svg+xml"),
    '噪点质感应使用内联 SVG feTurbulence'
  )
  assert.ok(
    heroCss.includes('[data-bg-depth]') &&
      heroCss.includes('translate: var(--bg-tx, 0px) var(--bg-ty, 0px)'),
    '背景层应通过 --bg-tx/--bg-ty 做指针视差'
  )
  assert.ok(
    homeHtml.includes('relative z-10 flex-1') && homeHtml.includes('relative z-10 mt-auto'),
    '主内容区与页脚应在装饰背景层之上'
  )
  for (const key of [
    'site-bg-grid-drift',
    'site-bg-hills-breathe',
    'site-bg-curtain-sway',
    'site-bg-curtain-sway-b',
    'site-bg-aurora-drift',
    'site-bg-ribbon-drift-a',
    'site-bg-ribbon-drift-b',
    'site-bg-filament-sweep',
    'site-bg-sheen-move',
    'site-bg-spin',
    'site-bg-spin-rev',
    'site-bg-twinkle'
  ]) {
    assert.ok(heroCss.includes(key), `全站背景应包含动效 ${key}`)
  }
  const siteBgReduced = [...heroCss.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\n\}/g)]
    .map((match) => match[0])
    .join('\n')
  for (const cls of [
    '.site-bg-grid',
    '.site-bg-hills',
    '.site-bg-aurora-curtain',
    '.site-bg-aurora',
    '.site-bg-ribbon',
    '.site-bg-filament',
    '.site-bg-sheen',
    '.site-bg-rings',
    '.site-bg-star'
  ]) {
    assert.ok(siteBgReduced.includes(cls), `prefers-reduced-motion 应停止背景动画 ${cls}`)
  }
  assert.ok(
    homeHtml.includes("querySelector('.site-bg')") &&
      homeHtml.includes('bgLayers') &&
      homeHtml.includes("setProperty('--bg-tx'") &&
      homeHtml.includes("setProperty('--bg-ty'"),
    '背景视差应复用全局单一指针脚本写入 --bg-tx/--bg-ty'
  )

  // 背景摄影作品：日间白猫特写 / 夜间上海夜景与月亮 + 主题融合遮罩
  assert.ok(
    homeHtml.includes('class="site-bg-photo"') &&
      homeHtml.includes('class="site-bg-photo-mask"') &&
      homeHtml.indexOf('class="site-bg"') < homeHtml.indexOf('class="site-bg-photo"') &&
      homeHtml.indexOf('class="site-bg-photo"') < homeHtml.indexOf('class="site-bg-photo-mask"') &&
      homeHtml.indexOf('class="site-bg-photo-mask"') < homeHtml.indexOf('class="site-bg-grid"'),
    '全站背景应在 .site-bg 底部输出背景图与遮罩层，并位于网格 / 丝带等装饰层之下'
  )
  const sitePhotoRule = heroCss.match(/\.site-bg-photo\s*\{[\s\S]*?\}/)
  const darkSitePhotoRule = heroCss.match(/\.dark \.site-bg-photo\s*\{[\s\S]*?\}/)
  const sitePhotoMaskRule = heroCss.match(/\.site-bg-photo-mask\s*\{[\s\S]*?\}/)
  const darkSitePhotoMaskRule = heroCss.match(/\.dark \.site-bg-photo-mask\s*\{[\s\S]*?\}/)
  assert.ok(
    sitePhotoRule &&
      sitePhotoRule[0].includes("url('/bg/day.webp')") &&
      sitePhotoRule[0].includes('background-size: cover') &&
      sitePhotoRule[0].includes('background-position: center') &&
      sitePhotoRule[0].includes('pointer-events: none') &&
      darkSitePhotoRule &&
      darkSitePhotoRule[0].includes("url('/bg/night.webp')"),
    '背景图应日间使用 /bg/day.webp、夜间 .dark 使用 /bg/night.webp，cover 全屏且不拦截交互'
  )
  assert.ok(
    sitePhotoMaskRule &&
      sitePhotoMaskRule[0].includes('pointer-events: none') &&
      sitePhotoMaskRule[0].includes('rgb(255 255 255 / 0.74)') &&
      sitePhotoMaskRule[0].includes('rgb(250 253 255 / 0.8)') &&
      darkSitePhotoMaskRule &&
      darkSitePhotoMaskRule[0].includes('rgb(16 13 34 / 0.54)') &&
      darkSitePhotoMaskRule[0].includes('rgb(26 21 64 / 0.6)'),
    '背景图遮罩应日间高不透明度白 / 淡粉彩、夜间深紫靛蓝半透明，且同样不拦截交互'
  )

  // 全站毛玻璃 + 液态玻璃 UI：卡片 / Header / 按钮 / 胶囊
  const cssRule = (selector) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const match = heroCss.match(new RegExp(`${escaped}\\s*\\{[\\s\\S]*?\\}`))
    return match ? match[0] : ''
  }
  assert.ok(
    heroCss.includes('-webkit-backdrop-filter: blur(16px) saturate(1.35)') &&
      heroCss.includes('backdrop-filter: blur(16px) saturate(1.35)'),
    '卡片应使用毛玻璃 backdrop-filter 模糊 + 饱和'
  )
  assert.ok(
    heroCss.includes('color-mix(in srgb, var(--surface) 72%, transparent)') &&
      heroCss.includes('inset 0 1px 0 rgb(255 255 255 / 0.65)'),
    '卡片应使用半透明玻璃底与顶部高光内描边'
  )
  assert.ok(
    heroCss.includes('.dark .card {') &&
      heroCss.includes('color-mix(in srgb, var(--surface) 62%, transparent)') &&
      heroCss.includes('inset 0 1px 0 rgb(255 255 255 / 0.18)'),
    '夜间卡片应有深色玻璃底与亮边高光覆盖'
  )
  assert.ok(
    cssRule('.site-header[data-scrolled="true"]').includes('backdrop-filter: blur(20px) saturate(1.5)') &&
      heroCss.includes('.dark .site-header[data-scrolled="true"]'),
    '顶部导航滚动后应为毛玻璃并有夜间覆盖'
  )
  for (const sel of [
    '.hero-social-link',
    '.hero-btn-primary',
    '.hero-btn-ghost',
    '.about-banner-person',
    '.post-pill',
    '.about-link-btn',
    '.about-social-link',
    '.about-project-card'
  ]) {
    assert.ok(cssRule(sel).includes('backdrop-filter: blur'), `${sel} 应使用毛玻璃 backdrop-filter`)
  }
  assert.ok(
    heroCss.includes('@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))'),
    '应提供不支持 backdrop-filter 时的降级样式'
  )

  // 侧栏 Butterfly 风格资料卡：GitHub 头像（失败回退首字）、品牌名、标语与三列统计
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

  // 全站卡片统一使用 .card 封装（翘动 + 鼠标光斑），自定义卡片也带 card 类
  assert.ok(homeHtml.includes('class="card card-hover group overflow-hidden'), '首页文章卡应使用 .card 封装效果')
  assert.ok(homeHtml.includes('class="card p-5 text-center"'), '侧栏资料卡应使用 .card 封装效果')
  assert.ok(
    toolsLayout.text.includes('class="card card-hover group overflow-hidden"'),
    '/tools/ 工具卡应使用 .card 封装效果'
  )
  const postsPage = await fetchPage(server.baseUrl, '/posts/')
  assert.ok(
    postsPage.text.includes('class="card timeline-card group"'),
    '文章列表时间线卡应使用 .card 封装效果'
  )
  for (const [label, html] of [
    ['首页', homeHtml],
    ['/posts/', postsPage.text],
    ['/tools/', toolsLayout.text]
  ]) {
    assert.ok(html.includes('class="site-bg"'), `${label} 应包含全站装饰背景层`)
  }

  // 卡片交互脚本：单一全局指针监听 + rAF，跨卡片连续换算局部光斑，不再逐卡绑定
  assert.equal(
    (homeHtml.match(/addEventListener\('pointermove'/g) || []).length,
    1,
    '卡片交互只应有一个全局 pointermove 监听'
  )
  assert.ok(homeHtml.includes("window.addEventListener('pointermove'"), '卡片交互应在 window 上监听 pointermove')
  assert.ok(!homeHtml.includes('cards.forEach'), '卡片交互不应逐卡遍历绑定事件')
  assert.ok(!homeHtml.includes("card.addEventListener('pointermove'"), '不应给每张卡片单独绑定 pointermove')
  assert.ok(!homeHtml.includes("card.addEventListener('pointerleave'"), '不应给每张卡片单独绑定 pointerleave')
  assert.ok(homeHtml.includes('requestAnimationFrame(update)'), '卡片交互应使用 rAF 节流')
  assert.ok(homeHtml.includes('getBoundingClientRect()'), '卡片交互应实时读取卡片 rect 换算局部坐标')
  assert.ok(homeHtml.includes('GLOW_REACH'), '卡片光效应有跨卡片邻域过渡')
  assert.ok(homeHtml.includes('MAX_TILT = 14'), '卡片最大翘动角度应提升到 14°')
  assert.ok(homeHtml.includes("setProperty('--lift', '-8px')"), '翘动抬起高度应为 -8px')
  assert.ok(homeHtml.includes("setProperty('--zoom', '1.03')"), '翘动缩放应为 1.03')
  const cardCss = read('src/styles/global.css')
  assert.ok(cardCss.includes('perspective(900px)'), '卡片翘动透视应增强为 900px')
  const tiltingRule = cardCss.match(/\.card\[data-tilting="true"\]\s*\{[\s\S]*?\}/)
  assert.ok(tiltingRule, '应存在 .card[data-tilting="true"] 样式规则')
  assert.ok(tiltingRule[0].includes('transform 0.09s ease-out'), '翘动过渡应更跟手（0.09s ease-out）')
  assert.ok(tiltingRule[0].includes('backface-visibility: hidden'), '翘动卡片应避免背面渲染导致的文字模糊')
  assert.ok(
    tiltingRule[0].includes('0 0 30px -6px') && tiltingRule[0].includes('0 28px 60px -22px'),
    '翘动高光与投影应加强'
  )
  assert.ok(homeHtml.includes("window.addEventListener('pointerout'"), '离开窗口 / 卡片区域时应统一清除')
  assert.ok(homeHtml.includes("document.addEventListener('visibilitychange'"), '页面隐藏时应清除光效')

  // 液态玻璃强化（glass-fx.css）：日/夜低不透明度玻璃 + 更强模糊，背景保持白底柔光
  const glassFxCss = read('src/styles/glass-fx.css')
  assert.ok(
    glassFxCss.includes('@layer components') &&
      glassFxCss.includes('blur(30px) saturate(1.7)') &&
      glassFxCss.includes('blur(30px) saturate(1.6)') &&
      glassFxCss.includes('rgb(255 255 255 / 0.24)') &&
      glassFxCss.includes('rgb(247 251 255 / 0.16)') &&
      glassFxCss.includes('rgb(38 29 66 / 0.36)') &&
      glassFxCss.includes('rgb(26 20 48 / 0.28)'),
    '液态玻璃强化应使用更低不透明度（日间 0.16–0.24 / 夜间 0.28–0.36）与更强 backdrop-filter 模糊'
  )
  assert.ok(
    glassFxCss.includes('html:not(.dark) .site-bg') &&
      glassFxCss.includes('#ffffff 0%') &&
      glassFxCss.includes('#fdfdff 46%'),
    '日间背景应保持白底 + 极淡柔光，为低不透明度玻璃提供可折射层次'
  )
  assert.ok(
    glassFxCss.includes('.dark .card {') &&
      glassFxCss.includes('.dark .card[data-glare="true"]') &&
      glassFxCss.includes('.dark .card-hover:hover') &&
      !glassFxCss.includes('.dark :where(.card)'),
    '夜间玻璃应使用 .dark .card 覆盖并保留 glare / hover 状态描边'
  )

  // 文章 Markdown 渲染：hexo-theme-reimu 风格与目录卡片
  const articlePage = await fetchPage(server.baseUrl, '/posts/meowstarmap-3-0/')
  assert.equal(articlePage.status, 200, '文章详情页应返回 200')
  const articleHtml = decodeHtml(articlePage.text)
  assert.ok(articleHtml.includes('class="prose"'), '文章正文应保留 .prose 容器')
  assert.ok(
    articleHtml.includes('<h2 id="为什么要重写">为什么要重写</h2>'),
    'Markdown 标题应保留原有 id 锚点，标题前缀 # 由 CSS 生成而不破坏文本'
  )
  assert.ok(
    articleHtml.includes('<strong>3.0 不是一次小版本迭代，而是一次从里到外的重写。</strong>'),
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
    '文章目录应输出 reimu 风格目录结构（data-toc / toc-list / toc-link）'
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
  const codeArticle = decodeHtml((await fetchPage(server.baseUrl, '/posts/flashgaze-scoring-cli/')).text)
  assert.ok(
    codeArticle.includes('<pre><code class="language-bash">'),
    'Markdown 代码块应保留 <pre><code class="language-..."> 输出，无 JS 仍可读'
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
    'prose 标题应通过 ::before 生成粉色 # 前缀'
  )
  assert.ok(
    proseH2After && proseH2After[0].includes('height: 3px') && proseH2After[0].includes('var(--accent)'),
    'prose H2 应带粉色短下划线'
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
    'prose 列表标记应使用 accent 粉色'
  )
  assert.ok(
    proseCode &&
      proseCode[0].includes('border-radius: 0.45rem') &&
      proseCode[0].includes('var(--accent-soft)'),
    'prose 行内 code 应为淡粉圆角 pill'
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
    '文章目录卡片应包含粉色圆点、层级缩进与当前项高亮样式'
  )
  assert.ok(
    cardCss.includes('.dark .prose blockquote') &&
      cardCss.includes('.dark .prose pre') &&
      cardCss.includes('.dark .prose table') &&
      cardCss.includes('.dark .toc-link.is-active'),
    'Markdown 渲染与目录应有暗色主题覆盖'
  )
  assert.ok(
    siteBgReduced.includes('.toc-link') && siteBgReduced.includes('.code-copy-btn'),
    'prefers-reduced-motion 应禁用目录与复制按钮过渡'
  )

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
  assert.ok(
    enArticleHtml.includes('aria-label="Back to top"') &&
      enArticleHtml.includes('Copyright') &&
      enArticleHtml.includes('Original link') &&
      enArticleHtml.includes('licensed under CC BY-NC-SA 4.0'),
    '英文文章页应显示英文版权声明、许可与回到顶部文案'
  )
  const localArticleOutdated = isPostOutdated('2026-12-16', new Date())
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
      backToTopCss[0].includes('backdrop-filter') &&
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
    siteBgReduced.includes('.reading-progress > span') &&
      siteBgReduced.includes('.back-to-top') &&
      siteBgReduced.includes('.copyright-copy-btn'),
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

  // 鼠标点击特效：全站固定 overlay + 轻量内联脚本 + 独立样式，不拦截交互
  const clickEffectSource = read('src/components/ClickEffect.astro')
  const clickEffectCss = read('src/styles/click-fx.css')
  const baseLayoutSource = read('src/layouts/BaseLayout.astro')
  assert.ok(
    homeHtml.includes('class="click-fx-layer"') &&
      homeHtml.includes('aria-hidden="true"') &&
      homeHtml.includes('data-click-fx') &&
      articleHtml.includes('data-click-fx'),
    '全站首页与文章页应输出 aria-hidden 的点击特效 overlay 层'
  )
  assert.ok(
    baseLayoutSource.includes("import '../styles/click-fx.css'") &&
      baseLayoutSource.includes("import ClickEffect from '../components/ClickEffect.astro'") &&
      baseLayoutSource.includes('<ClickEffect />'),
    'BaseLayout 应引入 click-fx 样式并渲染 ClickEffect'
  )
  assert.ok(
    clickEffectSource.includes("'pointerdown'") &&
      clickEffectSource.includes('{ passive: true }') &&
      clickEffectSource.includes("matchMedia('(hover: hover) and (pointer: fine)')") &&
      clickEffectSource.includes("matchMedia('(prefers-reduced-motion: reduce)')") &&
      clickEffectSource.includes('event.button !== 0') &&
      clickEffectSource.includes('input, textarea, select') &&
      !clickEffectSource.includes('preventDefault') &&
      !clickEffectSource.includes('stopPropagation'),
    '点击特效应仅在主键 / hover+fine 指针 / 非 reduced-motion 下触发，且不拦截默认行为'
  )
  for (const color of ['#ff8fc8', '#c9b6f7', '#8fd0ff', '#a8f0e0', '#ffd9a0']) {
    assert.ok(clickEffectSource.includes(color), `点击特效粒子应使用无限暖暖配色 ${color}`)
  }
  assert.ok(
    clickEffectSource.includes('MAX_PARTICLES = 14') &&
      clickEffectSource.includes('MIN_PARTICLES = 10') &&
      clickEffectSource.includes('MAX_ACTIVE_NODES') &&
      clickEffectSource.includes('animationend') &&
      clickEffectSource.includes('setTimeout') &&
      clickEffectSource.includes('removeChild'),
    '点击特效应每次生成 10–14 个粒子、限制总量并在动画结束后自动清理节点'
  )
  assert.ok(
    clickEffectCss.includes('.click-fx-layer') &&
      clickEffectCss.includes('position: fixed') &&
      clickEffectCss.includes('pointer-events: none') &&
      clickEffectCss.includes('z-index: 55') &&
      clickEffectCss.includes('.click-fx-ripple') &&
      clickEffectCss.includes('.click-fx-particle') &&
      clickEffectCss.includes('@keyframes click-fx-ripple') &&
      clickEffectCss.includes('@keyframes click-fx-burst') &&
      clickEffectCss.includes('@media (prefers-reduced-motion: reduce)') &&
      clickEffectCss.includes('@media (hover: none), (pointer: coarse)') &&
      !clickEffectCss.includes('http') &&
      !clickEffectCss.includes('@import') &&
      !clickEffectSource.includes('http'),
    '点击特效样式应为固定 pointer-events:none 层、含涟漪与粒子动画/降级且无外部资源'
  )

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
    '瞬选灵眸仓库'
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
  assert.ok(
    aboutHtmlDecoded.includes('data-overlay-theme="dark"') && !aboutHtmlDecoded.includes('data-overlay-theme="light"'),
    '关于页 Header 应保持深色横幅叠加主题，不受首页日间主题影响'
  )
  assert.ok(aboutHtmlDecoded.includes('class="site-bg"'), '关于页应包含全站装饰背景层')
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
    'card about-link-btn',
    'card about-social-link group',
    'card about-project-card group'
  ]) {
    assert.ok(aboutHtmlDecoded.includes(cls), `关于页卡片应使用 .card 封装效果：${cls}`)
  }
  // 顶部复用文章详情页通栏 post-banner 横幅（天空 + 云团 + 星星 + 波浪 + 白色标题/描述）
  for (const [label, html, title] of [
    ['中文关于页', aboutHtmlDecoded, '关于'],
    ['英文关于页', enAboutHtml, 'About']
  ]) {
    assert.match(
      html,
      /<header[^>]*class="post-banner[^"]*"[^>]*data-about-hero/,
      `${label}顶部应为通栏 post-banner 横幅`
    )
    assert.ok(html.includes('post-banner-sky'), `${label}横幅应包含暮色天空背景`)
    assert.ok(
      html.includes('post-cloud-a') && html.includes('post-cloud-d'),
      `${label}横幅应包含云团装饰`
    )
    assert.ok(html.includes('post-banner-stars') && html.includes('hero-star'), `${label}横幅应包含星星`)
    assert.ok(
      html.includes('post-banner-wave') && html.includes('post-banner-wave-track'),
      `${label}横幅应包含底部波浪`
    )
    assert.ok(html.includes('post-banner-title'), `${label}横幅应包含白色大标题结构`)
    assert.ok(html.includes('post-banner-desc'), `${label}横幅应包含 lead 描述结构`)
    assert.match(
      html,
      new RegExp(`<h1[^>]*class="post-banner-title[^"]*"[^>]*>${title}</h1>`),
      `${label}横幅应渲染 h1 白色标题「${title}」`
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
    'FlashGaze Repository'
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
  assert.ok(
    String(zhArticleItem.description).includes('Electron 41 + React 19 架构与插件体系'),
    'RSS 文章条目应保留摘要 description'
  )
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

  const assetMatch = home.text.match(/\/_astro\/[^"']+\.(?:css|js)/)
  assert.ok(assetMatch, '首页应引用 _astro 哈希资源')
  const asset = await fetchPage(server.baseUrl, assetMatch[0])
  assert.equal(asset.status, 200, '_astro 资源应可访问')
  assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable', '_astro 资源应设置 immutable 缓存')
} finally {
  await server.stop()
}

console.log('[acceptance] 通过：SSR 页面、404、尾斜杠规范化、canonical/hreflang、动态 sitemap/RSS/robots/llms 与缓存头正常')
