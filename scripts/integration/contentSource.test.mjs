import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { XMLParser } from 'fast-xml-parser'
import { fetchPage, root, startSsrServer } from '../lib/ssr-server.mjs'

const PUBLIC_API_BASE = 'https://public.example.test'

const backendZhPost = {
  translationKey: 'photography-journey',
  lang: 'zh',
  title: '后台中文源·摄影之路（验收）',
  description: '后台中文源摘要（验收）',
  body: '# 后台中文源标题\n\n来自假后台的中文正文标记 BACKEND_ZH_BODY。',
  category: '摄影',
  tags: ['后台验收'],
  cover: null,
  pubDate: '2026-12-20T00:00:00.000Z',
  updatedDate: '2026-12-21T00:00:00.000Z'
}

const backendOnlyPost = {
  translationKey: 'acceptance-api-only',
  lang: 'zh',
  title: '仅后台文章（验收）',
  description: '本地没有同 slug Markdown 的文章',
  body: '# 仅后台文章\n\nAPI_ONLY_BODY_MARKER 这段正文只来自假后台。',
  category: '开源工具',
  tags: ['验收'],
  cover: null,
  pubDate: '2026-12-18T00:00:00.000Z',
  updatedDate: '2026-12-18T00:00:00.000Z'
}

const legacyEnRow = {
  translationKey: 'acceptance-legacy-en',
  lang: 'en',
  title: 'LEGACY_EN_ROW_SHOULD_NOT_APPEAR',
  description: 'legacy',
  body: 'LEGACY_EN_ROW_SHOULD_NOT_APPEAR',
  category: 'Notes',
  tags: [],
  cover: null,
  pubDate: '2026-12-01T00:00:00.000Z',
  updatedDate: '2026-12-01T00:00:00.000Z'
}

const friend = {
  id: 'acceptance-friend',
  name: '验收友链 ACCEPT_FRIEND',
  url: 'https://example.com/',
  description: '集成测试假后台返回的友链',
  avatar: null
}

const backendUploadBase = 'https://api.example.test/api/site/uploads'

const backendStats = {
  totalViews: 12680,
  todayViews: 42,
  asOf: '2026-12-26T12:00:00.000Z'
}

const xmlParser = new XMLParser({ parseTagValue: false })

function guideLink(html, kind, href) {
  const link = html.match(new RegExp('<a\\b[^>]*data-guide="' + kind + '"[^>]*>[\\s\\S]*?</a>'))?.[0]
  assert.ok(link?.includes('href="' + href + '"'), '关于页 ' + kind + ' 导览应指向 ' + href)
  return link
}

function feedItems(xml) {
  const parsed = xmlParser.parse(xml)
  const channel = parsed?.rss?.channel
  assert.ok(channel, 'RSS 应为可解析的 XML 并包含 channel')
  if (!channel.item) return []
  return Array.isArray(channel.item) ? channel.item : [channel.item]
}

function backendPhoto(id, title, width, height, sortOrder, formats = ['image/avif', 'image/webp']) {
  const variant = (suffix, pixelWidth) => ({
    sources: formats.map((type) => ({
      type,
      url: `${backendUploadBase}/${id}-${suffix}.${type === 'image/avif' ? 'avif' : 'webp'}`
    })),
    src: `${backendUploadBase}/${id}-${suffix}.webp`,
    pixelWidth
  })
  return {
    id,
    title,
    width,
    height,
    sortOrder,
    sizes: {
      '4k': variant('4k', width),
      '2k': variant('2k', Math.min(width, 2560))
    }
  }
}

const backendPhotos = [
  { ...backendPhoto('photo-01', '01', 2996, 3973, 0),
    categories: ['portrait', 'night'], shooting: { camera: 'TEST_CAMERA', gps: 'PRIVATE_LOCATION' } },
  backendPhoto('photo-04', '04', 3100, 4000, 1),
  backendPhoto('photo-09', '09', 3000, 3900, 2),
  backendPhoto('photo-10', '10', 3000, 3900, 3),
  backendPhoto('photo-20', '20', 3000, 3900, 4),
  backendPhoto('photo-webp-only', '新照片', 3000, 2000, 5, ['image/webp']),
  backendPhoto('photo-06', '06', 3200, 1800, 6),
  backendPhoto('photo-07', '07', 1920, 1080, 7),
  backendPhoto('photo-08', '08', 3300, 2600, 8)
]

function startFakeAdminApi({ fail = false, empty = false, friends = null, posts = null, photos = null } = {}) {
  const requests = []
  let currentFriends = friends ?? (empty ? [] : [friend])
  const server = createServer((req, res) => {
    requests.push(req.url)
    res.setHeader('content-type', 'application/json; charset=utf-8')
    if (fail) {
      res.statusCode = 503
      res.end(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'fake outage' } }))
      return
    }
    if (req.url === '/api/site/posts') {
      res.end(JSON.stringify({ items: posts ?? (empty ? [] : [backendZhPost, backendOnlyPost, legacyEnRow]) }))
      return
    }
    if (req.url === '/api/site/friends') {
      res.end(JSON.stringify({ items: currentFriends }))
      return
    }
    if (req.url === '/api/site/photos') {
      res.end(JSON.stringify({ items: photos ?? (empty ? [] : backendPhotos) }))
      return
    }
    if (req.url === '/api/site/stats') {
      res.end(
        JSON.stringify(
          empty ? { totalViews: 0, todayViews: 0, asOf: backendStats.asOf } : backendStats
        )
      )
      return
    }
    res.statusCode = 404
    res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'not found' } }))
  })
  return new Promise((resolveServer) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      resolveServer({
        baseUrl: `http://127.0.0.1:${address.port}`,
        requests,
        setFriends: (next) => {
          currentFriends = next
        },
        close: () => new Promise((done) => server.close(done))
      })
    })
  })
}

function runAstroBuild(env = {}) {
  const cli = join(root, 'node_modules', 'astro', 'bin', 'astro.mjs')
  return new Promise((resolveBuild, rejectBuild) => {
    const child = spawn(process.execPath, [cli, 'build'], {
      cwd: root,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', ...env },
      stdio: ['ignore', 'pipe', 'pipe']
    })
    let output = ''
    child.stdout.on('data', (chunk) => {
      output += chunk.toString()
    })
    child.stderr.on('data', (chunk) => {
      output += chunk.toString()
    })
    const timer = setTimeout(() => {
      child.kill()
      rejectBuild(new Error(`astro build 超时：\n${output.slice(-2000)}`))
    }, 180_000)
    child.on('error', (error) => {
      clearTimeout(timer)
      rejectBuild(error)
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code === 0) resolveBuild(output)
      else rejectBuild(new Error(`astro build 退出码 ${code}：\n${output.slice(-2000)}`))
    })
  })
}

async function withStack(options, fn) {
  const api = await startFakeAdminApi(options)
  let ssr
  try {
    ssr = await startSsrServer({
      env: {
        ADMIN_API_BASE: api.baseUrl,
        SITE_DATA_CACHE_TTL_SECONDS: options.ttl ?? '60'
      }
    })
    await fn(api, ssr)
  } finally {
    if (ssr) await ssr.stop()
    await api.close()
  }
}

before(async () => {
  await runAstroBuild({ PUBLIC_ADMIN_API_BASE: PUBLIC_API_BASE })
  assert.ok(existsSync(join(root, 'dist', 'server', 'entry.mjs')), '构建产物应包含 SSR 入口')
})

test('配置 ADMIN_API_BASE：后台中文源覆盖本地、英文有译文用译文、无译文回退中文', async () => {
  await withStack({}, async (api, ssr) => {
    const startupRequestCount = api.requests.length
    const get = (path) => fetchPage(ssr.baseUrl, path)

    const homeRes = await get('/')
    assert.equal(homeRes.status, 200, '首页应返回 200')
    const homeHtml = homeRes.text
    assert.ok(homeHtml.includes('验收友链 ACCEPT_FRIEND'), '友链应写入首页')
    assert.ok(homeHtml.includes('用镜头收藏温度，用代码整理灵感。'), '首页应包含默认标语')
    assert.ok(
      homeHtml.includes('data-hero') &&
        homeHtml.includes('hero-stage') &&
        homeHtml.includes('aurora-blob-4') &&
        homeHtml.includes('float-shape-4') &&
        homeHtml.includes('data-overlay-theme="light"'),
      '首页 Hero 应包含日/夜主题与动效层，Header 使用亮底叠加主题'
    )
    assert.ok(homeHtml.includes('<link rel="canonical" href="https://www.qianqianlulu.cn/">'), '首页应包含 canonical')
    assert.ok(
      homeHtml.includes('hreflang="zh-CN"') && homeHtml.includes('hreflang="en"') && homeHtml.includes('hreflang="x-default"'),
      '首页应包含完整 hreflang'
    )

    const enHome = await get('/en/')
    assert.equal(enHome.status, 200, '英文首页应返回 200')
    assert.ok(enHome.text.includes('Warmth through a lens, inspiration through code.'), '英文首页应使用英文界面语言包')

    // 侧栏资料卡：GitHub 头像 + 当前语言文章/标签/分类统计
    assert.match(
      homeHtml,
      /<section[^>]*data-sidebar-profile[^>]*>[\s\S]*?src="https:\/\/github\.com\/QianQianLuLu1\.png\?size=240"/
    )
    assert.match(homeHtml, /data-sidebar-stat="posts"[^>]*>\s*5\s*</, '两篇后台文章加三篇随站科普')
    assert.match(homeHtml, /data-sidebar-stat="tags"[^>]*>\s*7\s*</, '后台与随站稿标签合并去重')
    assert.match(homeHtml, /data-sidebar-stat="categories"[^>]*>\s*3\s*</, '后台分类加计算机科普')
    assert.match(enHome.text, /data-sidebar-stat="posts"[^>]*>\s*5\s*</, '英文侧栏统计合并后的文章数')

    // 站点信息卡片：运行天数、当前语言文章数与后台 /api/site/stats 的访问量
    assert.ok(homeHtml.includes('data-site-info'), '首页侧栏应包含站点信息卡片')
    assert.ok(homeHtml.includes('站点信息'), '站点信息卡片应使用中文标题')
    assert.match(homeHtml, /data-site-info="running-days"[^>]*>\s*\d+\s*<span/, '站点信息卡片应渲染运行天数')
    assert.match(homeHtml, /data-site-info="total-views"[^>]*>\s*12680\s*<span/, '站点信息卡片应渲染总访问量')
    assert.match(homeHtml, /data-site-info="today-views"[^>]*>\s*42\s*<span/, '站点信息卡片应渲染今日访问量')
    assert.match(homeHtml, /data-site-info="posts"[^>]*>\s*\d+\s*<span/, '站点信息卡片应渲染文章数')
    assert.ok(
      enHome.text.includes('Site Info') && enHome.text.includes('Total views'),
      '英文首页应使用英文站点信息文案'
    )
    assert.match(enHome.text, /data-site-info="total-views"[^>]*>\s*12680/, '英文首页应渲染后台统计数字')

    assert.equal((await get('/posts/')).status, 200, '文章列表应返回 200')

    // 后台中文源覆盖本地同名文章；本地英文 Markdown 仍作为 /en/ 译文覆盖
    const zhArticle = await get('/posts/photography-journey/')
    assert.equal(zhArticle.status, 200, '中文文章页应返回 200')
    assert.ok(zhArticle.text.includes('后台中文源·摄影之路（验收）'), '中文文章页应使用后台中文源标题')
    assert.ok(
      zhArticle.text.includes('class="post-banner') && zhArticle.text.includes('post-banner-title'),
      '文章页应使用跟随主题的通栏标题'
    )
    assert.ok(zhArticle.text.includes('BACKEND_ZH_BODY'), '中文文章页应使用后台中文源正文')
    assert.ok(!zhArticle.text.includes('The Photography Journey: From Gear to Style'), '中文文章页不应出现英文译文标题')

    const enArticle = await get('/en/posts/photography-journey/')
    assert.equal(enArticle.status, 200, '英文文章页应返回 200')
    assert.ok(enArticle.text.includes('The Photography Journey: From Gear to Style'), '英文文章页应使用本地英文译文标题')
    assert.ok(enArticle.text.includes('People often ask how I got into photography.'), '英文文章页应使用本地英文译文正文')
    assert.ok(!enArticle.text.includes('后台中文源·摄影之路（验收）'), '有英文译文时不应回退中文标题')

    // 本地没有 Markdown 的后台文章：中英文页面都可用，英文无译文时回退中文源
    const apiOnlyZh = await get('/posts/acceptance-api-only/')
    assert.equal(apiOnlyZh.status, 200, '后台新文章应可访问中文页面')
    assert.ok(apiOnlyZh.text.includes('仅后台文章（验收）'), '后台新文章中文页面应含标题')
    assert.ok(apiOnlyZh.text.includes('API_ONLY_BODY_MARKER'), '后台新文章中文页面应含后台正文')

    const apiOnlyEn = await get('/en/posts/acceptance-api-only/')
    assert.equal(apiOnlyEn.status, 200, '无英文译文也应可访问 /en/ 文章页面')
    assert.ok(apiOnlyEn.text.includes('<html lang="en"') || apiOnlyEn.text.includes('lang="en"'), '英文页面应标记 en 语言')
    assert.ok(apiOnlyEn.text.includes('仅后台文章（验收）'), '无英文译文时 /en/ 页面应回退中文源标题')
    assert.ok(apiOnlyEn.text.includes('API_ONLY_BODY_MARKER'), '无英文译文时 /en/ 页面应回退中文源正文')
    assert.ok(
      apiOnlyEn.text.includes('rel="alternate" hreflang="zh-CN"') &&
        apiOnlyEn.text.includes('rel="alternate" hreflang="en"') &&
        apiOnlyEn.text.includes('rel="alternate" hreflang="x-default"'),
      '回退中文的英文文章页仍应输出各语言 hreflang'
    )
    assert.ok(
      apiOnlyEn.text.includes('rel="canonical" href="https://www.qianqianlulu.cn/en/posts/acceptance-api-only/"'),
      '英文回退页应输出英文 canonical'
    )

    // 英文文章列表同时包含有译文的文章与回退中文的文章
    const enList = await get('/en/posts/')
    assert.equal(enList.status, 200, '英文文章列表应返回 200')
    assert.ok(enList.text.includes('The Photography Journey: From Gear to Style'), '英文列表应含译文文章')
    assert.ok(enList.text.includes('仅后台文章（验收）'), '英文列表应含回退中文的文章')

    const fetchedTexts = [homeHtml, enHome.text, zhArticle.text, enArticle.text, apiOnlyZh.text, apiOnlyEn.text, enList.text]
    assert.ok(!fetchedTexts.some((text) => text.includes('LEGACY_EN_ROW_SHOULD_NOT_APPEAR')), '历史非中文行不应出现在页面')

    // 作品集照片来自后台 /api/site/photos：首页、作品集与默认 OG 图使用后端绝对 URL 并渲染 sources
    const galleryRes = await get('/gallery/')
    assert.equal(galleryRes.status, 200, '作品集页应返回 200')
    const galleryHtml = galleryRes.text
    const aboutRes = await get('/about/')
    assert.equal(aboutRes.status, 200, '关于页应返回 200')
    const aboutHtml = aboutRes.text
    assert.ok(
      aboutHtml.includes('本兮味的紫诏') && aboutHtml.includes('喵星图 3.0 插件化架构设计者'),
      '关于页应包含两位开发者信息与本兮味的紫诏的角色'
    )
    assert.ok(
      aboutHtml.includes('开发者 · 摄影创作者') && !aboutHtml.includes('独立创作者'),
      '关于页应使用新角色「开发者 · 摄影创作者」且不再出现「独立创作者」'
    )
    assert.ok(
      aboutHtml.includes('https://github.com/Utaoki-henji') && aboutHtml.includes('https://www.utaoki.online'),
      '关于页应包含本兮味的紫诏的 GitHub 与个人站链接'
    )
    for (const marker of ['data-about-hero', 'data-about-who', 'data-about-doing', 'data-about-projects']) {
      assert.ok(aboutHtml.includes(marker), `关于页应包含新设计区块 ${marker}`)
    }
    assert.ok(
      aboutHtml.includes('post-banner') &&
        aboutHtml.includes('post-banner-desc') &&
        aboutHtml.includes('post-banner-title'),
      '关于页顶部应复用文章详情页通栏 post-banner 横幅'
    )
    assert.ok(
      !aboutHtml.includes('about-hero-title') && !aboutHtml.includes('about-hero-watermark'),
      '关于页不应残留旧 about-hero 标记'
    )
    assert.ok(!aboutHtml.includes('post-pill-accent'), '关于页横幅不应再出现品牌胶囊标签')
    for (const cls of ['card about-person-card', 'about-link-btn', 'about-social-link group']) {
      assert.ok(aboutHtml.includes(cls), `关于页卡片应使用对应组件样式：${cls}`)
    }
    assert.doesNotMatch(aboutHtml, /data-about-journey|摄影之路/, '关于页不应再渲染摄影之路区块')
    for (const [prefix, html] of [['', aboutHtml], ['/en', (await get('/en/about/')).text]]) {
      const photo = guideLink(html, 'photo', prefix + '/gallery/')
      assert.ok(photo.includes('src="' + backendPhotos[0].sizes['2k'].src + '"'))
      assert.ok(photo.includes(backendPhotos[0].sizes['2k'].sources[0].url))
      assert.doesNotMatch(photo, /-4k\.|PRIVATE_LOCATION/)
    }
    assert.ok(
      aboutHtml.includes('https://meow.qianqianlulu.cn') &&
        aboutHtml.includes('https://github.com/QianQianLuLu1/FlashGaze'),
      '关于页项目与生态区块应包含喵星图官网与瞬选灵眸仓库链接'
    )
    for (const [label, html, files] of [
      ['首页', homeHtml, ['photo-01-2k.avif', 'photo-01-2k.webp']],
      ['作品集', galleryHtml, ['photo-01-2k.avif', 'photo-01-2k.webp', 'photo-webp-only-2k.webp']]
    ]) {
      for (const file of files) {
        assert.ok(html.includes(`${backendUploadBase}/${file}`), `${label}应使用后端照片 URL ${file}`)
      }
    }
    assert.match(
      galleryHtml,
      /<source[^>]*type="image\/avif"[^>]*srcSet="https:\/\/api\.example\.test\/api\/site\/uploads\/photo-01-2k\.avif"/i,
      '作品集卡片应渲染 avif source'
    )
    assert.match(
      homeHtml,
      /<source[^>]*type="image\/avif"[^>]*srcset="https:\/\/api\.example\.test\/api\/site\/uploads\/photo-01-2k\.avif"/i,
      '首页预览应渲染 avif source'
    )
    assert.ok(
      galleryHtml.includes(`${backendUploadBase}/photo-webp-only-2k.webp`) &&
        !galleryHtml.includes('photo-webp-only-2k.avif'),
      '只有 webp source 的新照片应正常渲染'
    )
    assert.ok(homeHtml.includes(`${backendUploadBase}/photo-01-4k.webp`), '默认 og:image 应使用首张照片的 4k src')
    assert.ok(
      !galleryHtml.includes('"/photos/') && !homeHtml.includes('"/photos/') && !aboutHtml.includes('"/photos/'),
      '页面不应再引用静态 /photos/ 路径'
    )

    // 英文页面同样使用后端照片；作品集 sources 保持后台数组顺序；JSON-LD ImageGallery 跟随后台排序
    const enGallery = await get('/en/gallery/')
    assert.equal(enGallery.status, 200, '英文作品集应返回 200')
    for (const [label, html] of [
      ['英文首页', enHome.text],
      ['英文作品集', enGallery.text]
    ]) {
      assert.ok(html.includes(`${backendUploadBase}/photo-01-2k.avif`), `${label}应使用后端照片 avif source`)
      assert.ok(html.includes(`${backendUploadBase}/photo-webp-only-2k.webp`), `${label}应包含仅 webp 的新照片`)
    }
    assert.ok(enHome.text.includes(`${backendUploadBase}/photo-01-4k.webp`), '英文首页默认 og:image 应使用首张照片的 4k src')

    for (const [html, prefix] of [[homeHtml, ''],[enHome.text, '/en']]) {
      const journey = html.match(/<section id="journey"[\s\S]*?<\/section>/)?.[0]
      const preview = html.match(/<section id="gallery"[\s\S]*?<\/section>/)?.[0]
      assert.ok(journey && preview)
      const hero = html.match(/<section id="home"[\s\S]*?<\/section>/)[0]
      const primary = hero.match(/<a[^>]*hero-btn-primary[^>]*>[\s\S]*?<\/a>/)[0]
      assert.ok(primary.includes('href="#tools"'))
      assert.ok(primary.includes(prefix ? 'Explore open-source projects' : '看开源项目'))
      assert.ok(!hero.includes('meow.qianqianlulu.cn'))
      assert.match(html, /id="home-content"[\s\S]+id="tools"[\s\S]+id="latest-posts"[\s\S]+id="gallery"[\s\S]+id="journey"[\s\S]+id="about"/)
      for (const photo of backendPhotos.slice(0, 8)) {
        assert.ok(preview.includes('href="' + prefix + '/gallery/#photo=' + photo.id + '"'))
      }
      assert.doesNotMatch(html, /PRIVATE_LOCATION/)
      const images = (block) => [...block.matchAll(/<img\b[^>]+src="([^"]+)"/g)].map((m) => m[1])
      assert.deepEqual(images(journey), ['09', '10', '20', '04'].map((id) =>
        backendUploadBase + '/photo-' + id + '-2k.webp'
      ), '摄影之路只匹配后台已有的阶段照片')
      assert.deepEqual(images(preview), backendPhotos.slice(0, 8).map((photo) =>
        photo.sizes['2k'].src
      ), '首页作品预览保留后台顺序，最多八张')
    }
    assert.equal(galleryHtml.match(/data-slot="photo-frame"/g)?.length, backendPhotos.length)
    for (const html of [galleryHtml, enGallery.text]) {
      assert.match(html, /data-gallery-filters/)
      assert.match(html, /data-category="portrait"/)
      assert.match(html, /data-category="night"/)
      assert.doesNotMatch(html, /data-category="game"|PRIVATE_LOCATION/)
      assert.match(html, /TEST_CAMERA/)
    }
    assert.ok(galleryHtml.includes('sm:columns-2') && galleryHtml.includes('xl:columns-4'))

    const firstPicture = [...galleryHtml.matchAll(/<picture>([\s\S]*?)<\/picture>/g)]
      .map((match) => match[1])
      .find((block) => block.includes(`${backendUploadBase}/photo-01-2k.avif`))
    assert.ok(firstPicture, '作品集应包含 photo-01 的 <picture> 卡片')
    const avifIndex = firstPicture.indexOf('type="image/avif"')
    const webpIndex = firstPicture.indexOf('type="image/webp"')
    assert.ok(avifIndex >= 0 && webpIndex > avifIndex, '作品集卡片 sources 应按后台数组顺序（avif 在 webp 前）渲染')

    const ldBlocks = [...galleryHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) =>
      JSON.parse(match[1])
    )
    const galleryLd = ldBlocks.find((item) => item['@type'] === 'ImageGallery')
    assert.ok(galleryLd, '作品集页应输出 ImageGallery JSON-LD')
    assert.equal(galleryLd.numberOfItems, backendPhotos.length, 'ImageGallery.numberOfItems 应等于照片总数')
    assert.deepEqual(
      galleryLd.image,
      backendPhotos.map((photo) => `${backendUploadBase}/${photo.id}-2k.webp`),
      'ImageGallery JSON-LD image 应按后台 sortOrder 顺序使用 2k src'
    )

    // 动态端点运行时使用后台数据
    const sitemap = await get('/sitemap-0.xml')
    assert.equal(sitemap.status, 200, 'sitemap-0 应返回 200')
    assert.ok(sitemap.text.includes('https://www.qianqianlulu.cn/posts/acceptance-api-only/'), 'sitemap 应包含后台新文章')
    assert.ok(sitemap.text.includes('https://www.qianqianlulu.cn/tools/meowstarmap/'), 'sitemap 应包含工具 URL')
    assert.ok(sitemap.text.includes('<lastmod>'), 'sitemap 应包含 lastmod')
    assert.ok(!sitemap.text.includes('LEGACY_EN_ROW_SHOULD_NOT_APPEAR'), 'sitemap 不应包含历史非中文行')
    assert.equal((await get('/sitemap-index.xml')).status, 200, 'sitemap-index 应返回 200')
    assert.equal((await get('/robots.txt')).status, 200, 'robots.txt 应返回 200')
    const rssRes = await get('/rss.xml')
    assert.equal(rssRes.status, 200, 'RSS 应返回 200')
    assert.ok(!rssRes.text.includes('content:encoded'), 'RSS 不应输出 content:encoded 正文全文')
    assert.ok(!rssRes.text.includes('BACKEND_ZH_BODY'), 'RSS 不应包含文章正文全文')
    const zhFeedItems = feedItems(rssRes.text)
    assert.ok(zhFeedItems.length >= 3, 'RSS 应包含文章与友链条目')
    const zhPostItem = zhFeedItems.find((item) => item.title === backendZhPost.title)
    assert.ok(zhPostItem, 'RSS 应包含后台中文源文章')
    assert.equal(zhPostItem.description, backendZhPost.description, 'RSS 文章条目应保留摘要 description')
    const zhFriendItem = zhFeedItems[zhFeedItems.length - 1]
    assert.equal(zhFriendItem.title, '友情链接', 'RSS 末尾应追加中文友情链接条目')
    assert.equal(zhFriendItem.link, 'https://www.qianqianlulu.cn/links/', '中文友链 item 应指向 /links/')
    const zhFriendsDescription = String(zhFriendItem.description)
    assert.ok(zhFriendsDescription.includes('<ul>') && zhFriendsDescription.includes('<li>'), '友链 item 应输出 HTML 列表')
    assert.ok(zhFriendsDescription.includes(`href="${friend.url}"`), '友链 item 应包含友链 URL')
    assert.ok(zhFriendsDescription.includes(friend.name), '友链 item 应包含友链名称')
    assert.ok(
      zhFriendsDescription.includes('target="_blank"') && zhFriendsDescription.includes('rel="noopener noreferrer"'),
      '友链 item 链接应新标签页打开并带 noopener noreferrer'
    )
    assert.ok(!rssRes.text.includes('LEGACY_EN_ROW_SHOULD_NOT_APPEAR'), '中文 RSS 不应包含历史非中文行')

    const enRssRes = await get('/en/rss.xml')
    assert.equal(enRssRes.status, 200, '英文 RSS 应返回 200')
    assert.ok(!enRssRes.text.includes('content:encoded'), '英文 RSS 不应输出 content:encoded 正文全文')
    assert.ok(!enRssRes.text.includes('People often ask how I got into photography.'), '英文 RSS 不应包含英文正文全文')
    const enFeedItems = feedItems(enRssRes.text)
    const enPostItem = enFeedItems.find((item) => item.title === 'The Photography Journey: From Gear to Style')
    assert.ok(enPostItem, '英文 RSS 应包含英文译文文章')
    assert.ok(String(enPostItem.description).length > 0, '英文 RSS 文章条目应保留摘要 description')
    const enFriendItem = enFeedItems[enFeedItems.length - 1]
    assert.equal(enFriendItem.title, 'Friends', '英文 RSS 末尾应追加 Friends 条目')
    assert.equal(enFriendItem.link, 'https://www.qianqianlulu.cn/en/links/', '英文友链 item 应指向 /en/links/')
    const enFriendsDescription = String(enFriendItem.description)
    assert.ok(
      enFriendsDescription.includes(friend.name) && enFriendsDescription.includes(friend.url),
      '英文友链 item 应包含后台友链'
    )

    const llms = await get('/llms.txt')
    assert.equal(llms.status, 200, 'llms.txt 应返回 200')
    assert.ok(llms.text.includes('仅后台文章（验收）'), 'llms.txt 应包含后台新文章')
    assert.ok(!llms.text.includes('LEGACY_EN_ROW_SHOULD_NOT_APPEAR'), 'llms.txt 不应包含历史非中文行')

    // 404、尾斜杠规范化与静态资源/端点例外
    const missing = await get('/definitely-missing/')
    assert.equal(missing.status, 404, '未知路径应返回 404')
    assert.ok(missing.text.includes('页面不存在'), '未知路径应渲染 404 页面')
    assert.ok(missing.text.includes('noindex'), '404 页应包含 noindex')
    assert.ok(!missing.text.includes('rel="canonical"'), '404 页不应输出 canonical')
    assert.ok(!/<link[^>]*rel="alternate"[^>]*hreflang=/.test(missing.text), '404 页不应输出 hreflang alternate')

    const noSlash = await get('/en/posts/acceptance-api-only')
    assert.equal(noSlash.status, 301, '无尾斜杠页面应返回 301')
    assert.equal(noSlash.headers.get('location'), '/en/posts/acceptance-api-only/', '应重定向到带尾斜杠的规范 URL')

    assert.equal((await get('/projects/nikki-cover.webp')).status, 200, '静态资源不应被重定向')
    assert.equal((await get('/robots.txt')).status, 200, '端点不应被重定向')
    for (const bgPath of ['/bg/day.webp', '/bg/night.webp']) {
      const bgRes = await fetch(`${ssr.baseUrl}${bgPath}`, { redirect: 'manual' })
      assert.equal(bgRes.status, 200, `${bgPath} 背景图应返回 200，不应被尾斜杠重定向或 404`)
      assert.equal(bgRes.headers.get('location'), null, `${bgPath} 不应返回 301 重定向`)
      assert.match(bgRes.headers.get('content-type') ?? '', /^image\/webp\b/i, `${bgPath} 应返回 image/webp`)
      await bgRes.arrayBuffer()
    }

    // TTL 缓存命中后不应重复请求后台（首页首屏已加载 posts/friends/photos）
    assert.equal(api.requests.length, startupRequestCount, 'TTL 缓存命中后不应重复请求后台')
    assert.ok(api.requests.includes('/api/site/posts'), '运行时应请求 /api/site/posts')
    assert.ok(api.requests.includes('/api/site/friends'), '运行时应请求 /api/site/friends')
    assert.ok(api.requests.includes('/api/site/photos'), '运行时应请求 /api/site/photos')
    assert.ok(api.requests.includes('/api/site/stats'), '运行时应请求 /api/site/stats')
    assert.ok(
      !api.requests.some((url) => url.startsWith('/api/site/settings')),
      '不应再请求已移除的 /api/site/settings'
    )
  })
})

test('相册中夹有残缺记录时仍能浏览有效作品，只有 2K 的照片仍可作为分享封面', async () => {
  const partial = backendPhoto('partial', '仅有缩略图', 2000, 1500, 1)
  partial.sizes = { '2k': { src: partial.sizes['2k'].src, pixelWidth: 2000, gps: 'PRIVATE_LOCATION' } }
  const photos = [
    null, { id: 'pending', sizes: {} }, partial, backendPhotos[0], backendPhotos[0],
    { ...backendPhotos[1], id: '', title: '无效标识' }
  ]
  await withStack({ photos }, async (_, ssr) => {
    const home = await fetchPage(ssr.baseUrl, '/')
    assert.equal(home.status, 200)
    assert.ok(home.text.includes('href="/gallery/#photo=partial"'))
    assert.ok(home.text.includes('property="og:image" content="' + partial.sizes['2k'].src + '"'))
    const gallery = await fetchPage(ssr.baseUrl, '/gallery/')
    assert.equal(gallery.status, 200)
    assert.deepEqual([...gallery.text.matchAll(/data-photo-id="([^"]+)"/g)].map(m => m[1]), ['partial', 'photo-01'])
    assert.ok(gallery.text.includes('"numberOfItems":2'))
    assert.ok(!gallery.text.includes('PRIVATE_LOCATION'))
  })
})

test('假后台返回 503 时 SSR 仍可渲染并回退本地中文源，英文译文覆盖继续生效', async () => {
  await withStack({ fail: true }, async (api, ssr) => {
    const get = (path) => fetchPage(ssr.baseUrl, path)

    const localZhRaw = readFileSync(join(root, 'src/content/posts/photography-journey-zh.md'), 'utf8')
    const localZhTitle = /^title:\s*'(.+)'$/m.exec(localZhRaw)?.[1]
    assert.ok(localZhTitle, '应能读取本地中文源标题')

    const zhArticle = await get('/posts/photography-journey/')
    assert.equal(zhArticle.status, 200, '后台失败时中文文章页应回退本地内容')
    assert.ok(zhArticle.text.includes(localZhTitle), '后台失败时应回退本地中文源标题')
    assert.ok(!zhArticle.text.includes('BACKEND_ZH_BODY'), '后台失败时不应出现假后台正文')

    const enArticle = await get('/en/posts/photography-journey/')
    assert.equal(enArticle.status, 200, '后台失败时英文译文页应返回 200')
    assert.ok(enArticle.text.includes('The Photography Journey: From Gear to Style'), '回退本地源时英文译文覆盖仍应生效')
    assert.ok(!enArticle.text.includes('后台中文源·摄影之路（验收）'), '回退本地源时不应出现假后台标题')

    assert.equal((await get('/posts/acceptance-api-only/')).status, 404, '后台失败时不应出现仅后台文章')
    assert.equal((await get('/en/posts/acceptance-api-only/')).status, 404, '后台失败时英文侧也不应有仅后台文章')

    // 照片接口失败回退空数组：页面仍可渲染，显示空态/省略配图，OG 回退本地封面
    const homeFailHtml = (await get('/')).text
    assert.doesNotMatch(homeFailHtml, /<section id="gallery"/)
    assert.match(homeFailHtml, /<section id="journey"/)
    assert.match(homeFailHtml, /<a\b(?=[^>]*hero-btn-primary)[^>]*href="#tools"/)
    const index = JSON.parse((await get('/search-index.json')).text)
    assert.equal(index.filter(item => item.url === '/posts/nikki-graphics-settings/').length, 1, '失败回退不重复补入随站稿')
    // 站点统计接口失败降级：页面仍 200，卡片保留运行天数与文章数，不显示访问量
    assert.equal((await get('/')).status, 200, '统计接口失败时首页仍应返回 200')
    assert.ok(homeFailHtml.includes('data-site-info'), '统计接口失败时仍应渲染站点信息卡片')
    assert.ok(homeFailHtml.includes('站点信息'), '统计接口失败时卡片标题仍应展示')
    assert.match(homeFailHtml, /data-site-info="running-days"[^>]*>\s*\d+\s*<span/, '统计失败时仍应展示运行天数')
    assert.match(homeFailHtml, /data-site-info="posts"[^>]*>\s*\d+\s*<span/, '统计失败时仍应展示文章数')
    assert.ok(!homeFailHtml.includes('data-site-info="total-views"'), '统计失败时不应展示总访问量')
    assert.ok(!homeFailHtml.includes('data-site-info="today-views"'), '统计失败时不应展示今日访问量')
    assert.ok((await get('/gallery/')).text.includes('还没有照片'), '照片为空时作品集应显示空态')
    const aboutFailRes = await get('/about/')
    assert.equal(aboutFailRes.status, 200, '照片为空时关于页仍应返回 200')
    const aboutHtml = aboutFailRes.text
    assert.ok(aboutHtml.includes('本兮味的紫诏') && aboutHtml.includes('data-about-hero'), '照片为空时关于页仍应正常渲染双人卡片')
    assert.doesNotMatch(aboutHtml, /data-about-journey|摄影之路/, '关于页不应再渲染摄影之路区块')
    guideLink(aboutHtml, 'photo', '/posts/photography-journey/')
    assert.ok(
      aboutHtml.includes('https://www.qianqianlulu.cn/projects/nikki-cover.webp'),
      '照片为空时默认 og:image 应回退本地封面'
    )

    assert.ok(api.requests.includes('/api/site/posts'), '后台不可用时仍应尝试请求文章接口')
    assert.ok(api.requests.includes('/api/site/friends'), '后台不可用时仍应尝试请求友链接口')
    assert.ok(api.requests.includes('/api/site/photos'), '后台不可用时仍应尝试请求照片接口')
    assert.ok(api.requests.includes('/api/site/stats'), '后台不可用时仍应尝试请求站点统计接口')
  })
})

test('后台可达但文章、友链与照片均为空：页面空态正确且侧栏仍提供申请友链入口', async () => {
  await withStack({ empty: true }, async (api, ssr) => {
    const get = (path) => fetchPage(ssr.baseUrl, path)

    // 后台正常返回空列表时只显示显式发布的随站稿，普通本地稿继续隐藏。
    assert.equal((await get('/posts/photography-journey/')).status, 404, '空文章列表时本地文章应返回 404')
    for (const prefix of ['', '/en']) {
      assert.equal((await get(prefix + '/posts/meowstarmap-3-0/')).status, 404, '本地新版不得恢复下架专题')
      const tool = await get(prefix + '/tools/meowstarmap/')
      assert.equal(tool.status, 200)
      assert.doesNotMatch(tool.text, /\/posts\/meowstarmap-3-0\/|href="#guides"/)
    }
    assert.equal((await get('/posts/')).status, 200, '空文章列表时文章列表页仍可访问')
    assert.ok((await get('/gallery/')).text.includes('还没有照片'), '空照片列表时作品集应显示空态')
    const emptyHomeHtml = (await get('/')).text
    assert.doesNotMatch(emptyHomeHtml, /<section id="gallery"/)
    assert.match(emptyHomeHtml, /<a\b(?=[^>]*hero-btn-primary)[^>]*href="#tools"/)
    assert.match(emptyHomeHtml, /href="#latest-posts"/)
    assert.match(emptyHomeHtml, /data-guides/)
    assert.equal((await get('/posts/meowstarmap-3-0/')).status, 404)
    const index = JSON.parse((await get('/search-index.json')).text)
    assert.equal(index.length, 6, '三篇随站稿各有中英文视图')
    for (const slug of ['nikki-pc-troubleshooting', 'nikki-graphics-settings', 'nikki-shader-cache']) {
      for (const prefix of ['', '/en']) {
        const url = prefix + '/posts/' + slug + '/'
        assert.equal(index.filter(item => item.url === url).length, 1)
        assert.equal((await get(url)).status, 200)
      }
    }
    assert.match(emptyHomeHtml, /href="https:\/\/meow.qianqianlulu.cn"/)
    assert.match((await get('/gallery/')).text, /href="\/#journey"/)
    assert.match((await get('/en/gallery/')).text, /href="\/en\/#journey"/)
    for (const prefix of ['', '/en']) {
      guideLink((await get(prefix + '/about/')).text, 'photo', prefix + '/#journey')
    }
    // 后台统计为零时，卡片仍应计入随站稿
    assert.ok(emptyHomeHtml.includes('data-site-info'), '空数据时仍应渲染站点信息卡片')
    assert.match(emptyHomeHtml, /data-site-info="running-days"[^>]*>\s*\d+\s*<span/, '空数据时仍应展示运行天数')
    assert.match(emptyHomeHtml, /data-site-info="total-views"[^>]*>\s*0\s*<span/, '空数据时总访问量应为 0')
    assert.match(emptyHomeHtml, /data-site-info="today-views"[^>]*>\s*0\s*<span/, '空数据时今日访问量应为 0')
    assert.match(emptyHomeHtml, /data-site-info="posts"[^>]*>\s*3\s*<span/, '空后台只计入三篇随站科普')

    const zhLinks = await get('/links/')
    assert.equal(zhLinks.status, 200, '中文友链页应返回 200')
    assert.ok(zhLinks.text.includes('data-friend-application'), '中文友链页应包含申请表单组件')
    for (const field of ['name', 'url', 'description', 'avatar', 'honeypot']) {
      assert.ok(zhLinks.text.includes(`name="${field}"`), `中文申请表单应包含字段 ${field}`)
    }
    assert.ok(zhLinks.text.includes(`data-api="${PUBLIC_API_BASE}"`), '前端公开接口地址应来自构建期 PUBLIC_ADMIN_API_BASE')
    assert.ok(zhLinks.text.includes('/api/site/friend-applications'), '中文友链页应引用公开申请接口')
    assert.ok(zhLinks.text.includes('请先在贵站挂上本站友链'), '中文友链页应说明先挂本站友链的要求')
    assert.ok(zhLinks.text.includes('提交时会自动检测'), '中文友链页应说明提交时自动检测')
    assert.ok(zhLinks.text.includes('https://www.qianqianlulu.cn/'), '中文友链页应展示本站地址')
    assert.ok(zhLinks.text.includes('https://www.qianqianlulu.cn/favicon.svg'), '中文友链页应展示本站头像地址')
    assert.ok(zhLinks.text.includes('还没有友链'), '无友链时中文友链页应显示空态')

    const enLinks = await get('/en/links/')
    assert.equal(enLinks.status, 200, '英文友链页应返回 200')
    assert.ok(enLinks.text.includes('data-friend-application'), '英文友链页应包含申请表单组件')
    assert.ok(enLinks.text.includes('Apply for a Link Exchange'), '英文友链页应使用英文语言包标题')
    assert.ok(enLinks.text.includes('Please add a link to this site on your website first.'), '英文友链页应说明先挂本站友链的要求')
    assert.ok(enLinks.text.includes('https://www.qianqianlulu.cn/favicon.svg'), '英文友链页应展示本站头像地址')

    // 侧栏友链卡片始终展示：无友链时仍有「申请友链」入口，并按语言前缀指向 /links/ 或 /en/links/
    for (const [path, href, label] of [
      ['/', '/links/', '申请友链'],
      ['/en/', '/en/links/', 'Apply for a link']
    ]) {
      const html = (await get(path)).text
      assert.ok(html.includes('还没有友链') || html.includes('No links yet'), `${path} 应显示无友链空态`)
      const escapedHref = href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      assert.match(
        html,
        new RegExp(`<a[^>]*href="${escapedHref}"[^>]*>\\s*${label}`),
        `${path} 侧栏应有指向 ${href} 的「${label}」入口`
      )
    }

    assert.ok(api.requests.includes('/api/site/posts'), '运行时应请求文章接口')
    assert.ok(api.requests.includes('/api/site/friends'), '运行时应请求友链接口')
    assert.ok(api.requests.includes('/api/site/photos'), '运行时应请求照片接口')
    assert.ok(api.requests.includes('/api/site/stats'), '运行时应请求站点统计接口')
  })
})

test('科普入口只依赖中文源分类，英译与中文回退共用分类页、站点地图、搜索与相关阅读', async () => {
  // 共享标签使两篇较早的后台文章彼此优先于仅同分类的随站稿。
  const posts = [backendZhPost, backendOnlyPost].map(item => ({...item, category: '计算机科普', tags: [...item.tags, '验收专题']}))
  await withStack({posts}, async (_, ssr) => {
    const get = (path) => fetchPage(ssr.baseUrl, path)
    const sitemap = (await get('/sitemap-0.xml')).text
    const search = (await get('/search-index.json')).text
    for (const [prefix, label] of [['', '计算机科普'], ['/en', 'Computer Guides']]) {
      const category = prefix + '/categories/' + encodeURIComponent(label) + '/'
      for (const url of [prefix + '/', prefix + '/posts/']) {
        const html = (await get(url)).text
        const link = html.match(/<a[^>]*data-guides[^>]*>[\s\S]*?<\/a>/)?.[0]
        assert.ok(link?.includes('href="' + category + '"') && link.includes(label), url)
      }
      const archive = await get(category)
      assert.equal(archive.status, 200)
      assert.ok(sitemap.includes(category))
      assert.ok(search.includes(label))
      for (const post of posts) assert.ok(archive.text.includes(prefix + '/posts/' + post.translationKey + '/'))
      const detail = (await get(prefix + '/posts/photography-journey/')).text
      const related = detail.match(/<section[^>]*data-related-posts[\s\S]*?<\/section>/)?.[0]
      assert.ok(related?.includes(prefix + '/posts/acceptance-api-only/'))
    }
  })
})

test('喵星图专题使用较新修订，详情、搜索、RSS、英文译文保持同一发布条目', async () => {
  const slug = 'meowstarmap-3-0'
  const story = {
    ...backendZhPost, translationKey: slug, title: '后台专题修订', body: '后台专题正文',
    description: '后台专题摘要', pubDate: '2026-12-16T02:00:00Z'
  }
  for (const [updatedDate, preferLocal] of [['2026-12-26T11:36:45Z', true], ['2027-03-01T00:00:00Z', false]]) {
    await withStack({ posts: [{ ...story, updatedDate }] }, async (_, ssr) => {
      const get = async path => (await fetchPage(ssr.baseUrl, path)).text
      const index = JSON.parse(await get('/search-index.json'))
      for (const prefix of ['', '/en']) {
        const path = prefix + '/posts/' + slug + '/'
        const article = await get(path)
        const local = preferLocal || Boolean(prefix)
        assert.equal(article.includes('ParamBox'), local)
        assert.equal(article.includes(story.body), !local)
        assert.ok(article.includes('2026-12-16T02:00:00.000Z'))
        const items = index.filter(post => post.url === path)
        assert.equal(items.length, 1)
        assert.equal(items[0].title === story.title, !local)
        assert.equal((await get(prefix + '/rss.xml')).includes(story.description), !local)
        assert.ok((await get(prefix + '/tools/meowstarmap/')).includes('href="' + path + '"'))
      }
    })
  }
})

test('后台同键覆盖随站稿，中英文文章、索引、订阅、工具指南均不重复', async () => {
  const slug = 'nikki-graphics-settings'
  const replacement = {
    ...backendZhPost, translationKey: slug, category: '计算机科普', title: '后台画质新标题',
    pubDate: '2026-12-28T00:00:00Z', updatedDate: '2026-12-28T00:00:00Z'
  }
  // 非科普文章发布时间更晚，导览仍应选最新科普文章。
  const newerPost = { ...backendOnlyPost, pubDate: '2026-12-29T00:00:00Z', updatedDate: '2026-12-29T00:00:00Z' }
  await withStack({posts: [replacement, newerPost]}, async (_, ssr) => {
    const get = async path => (await fetchPage(ssr.baseUrl, path)).text
    const index = JSON.parse(await get('/search-index.json'))
    for (const prefix of ['', '/en']) {
      const path = prefix + '/posts/' + slug + '/'
      const title = prefix ? 'How to balance image quality and frame rate in Infinity Nikki on PC' : replacement.title
      assert.deepEqual(index.filter(item => item.url === path).map(item => item.title), [title])
      guideLink(await get(prefix + '/about/'), 'post', path)
      const article = await get(path)
      assert.ok(article.includes(title))
      assert.equal(article.includes('BACKEND_ZH_BODY'), !prefix)
      const feed = feedItems(await get(prefix + '/rss.xml'))
      assert.deepEqual(feed.filter(item => item.link.endsWith(path)).map(item => item.title), [title])
      const doctor = await get(prefix + '/tools/nikki-doctor/')
      assert.equal(doctor.split('href="' + path + '"').length - 1, 1)
      assert.ok(doctor.includes(title))
    }
  })
})

test('英文页的单篇分类使用单数，缺译文章按中文正文计算字数和时长', async () => {
  const posts = [{...backendOnlyPost, category: 'Troubleshooting', body: '字'.repeat(800), pubDate: '2026-12-28T00:00:00Z'}]
  await withStack({posts}, async (_, ssr) => {
    const get = async path => (await fetchPage(ssr.baseUrl, path)).text
    const archive = await get('/en/categories/Troubleshooting/')
    assert.ok(archive.includes('1 post') && !archive.includes('1 posts'))
    assert.ok((await get('/en/posts/')).includes('4 posts'))
    const home = await get('/en/')
    assert.ok(home.includes('800 characters') && home.includes('2 min read'))
    const article = await get('/en/posts/acceptance-api-only/')
    assert.ok(article.includes('2 min read') && article.includes('class="prose" lang="zh-CN"'))
  })
})

test('RSS 友链条目随后台数据在 TTL 后更新，且特殊字符正确转义', async () => {
  const friendA = {
    id: 'ttl-friend-a',
    name: 'TTL_FRIEND_A "引号" <tag>',
    url: 'https://a.example.test/?a=1&b=2',
    description: 'A & B <tag> "quoted"',
    avatar: null
  }
  const friendB = {
    id: 'ttl-friend-b',
    name: 'TTL_FRIEND_B',
    url: 'https://b.example.test/',
    description: 'second friend',
    avatar: null
  }
  await withStack({ friends: [friendA], ttl: '0.2' }, async (api, ssr) => {
    const get = (path) => fetchPage(ssr.baseUrl, path)
    const firstRes = await get('/rss.xml')
    assert.equal(firstRes.status, 200, 'RSS 应返回 200')
    const firstDescription = String(feedItems(firstRes.text).at(-1).description)
    assert.ok(firstDescription.includes('TTL_FRIEND_A &quot;引号&quot; &lt;tag&gt;'), '友链名称中的特殊字符应正确转义')
    assert.ok(firstDescription.includes('href="https://a.example.test/?a=1&amp;b=2"'), '友链 URL 中的 & 应正确转义')
    assert.ok(firstDescription.includes('A &amp; B &lt;tag&gt; &quot;quoted&quot;'), '友链描述中的特殊字符应正确转义')

    api.setFriends([friendB])
    await new Promise((resolveWait) => setTimeout(resolveWait, 350))
    const secondRes = await get('/rss.xml')
    assert.equal(secondRes.status, 200, 'TTL 过期后 RSS 应仍返回 200')
    const secondDescription = String(feedItems(secondRes.text).at(-1).description)
    assert.ok(secondDescription.includes('TTL_FRIEND_B'), 'TTL 过期后 RSS 应包含更新后的友链')
    assert.ok(!secondDescription.includes('TTL_FRIEND_A'), 'TTL 过期后 RSS 不应保留旧友链')
    assert.ok(
      api.requests.filter((url) => url === '/api/site/friends').length >= 2,
      'TTL 过期后应重新请求友链接口'
    )
  })
})
