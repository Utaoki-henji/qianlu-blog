import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const distDir = join(root, 'dist')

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
  backendPhoto('photo-01', '01', 2996, 3973, 0),
  backendPhoto('photo-04', '04', 3100, 4000, 1),
  backendPhoto('photo-09', '09', 3000, 3900, 2),
  backendPhoto('photo-10', '10', 3000, 3900, 3),
  backendPhoto('photo-20', '20', 3000, 3900, 4),
  backendPhoto('photo-webp-only', '新照片', 3000, 2000, 5, ['image/webp'])
]

function startFakeAdminApi({ fail = false, empty = false } = {}) {
  const requests = []
  const server = createServer((req, res) => {
    requests.push(req.url)
    res.setHeader('content-type', 'application/json; charset=utf-8')
    if (fail) {
      res.statusCode = 503
      res.end(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'fake outage' } }))
      return
    }
    if (req.url === '/api/site/posts') {
      res.end(JSON.stringify({ items: empty ? [] : [backendZhPost, backendOnlyPost, legacyEnRow] }))
      return
    }
    if (req.url === '/api/site/friends') {
      res.end(JSON.stringify({ items: empty ? [] : [friend] }))
      return
    }
    if (req.url === '/api/site/photos') {
      res.end(JSON.stringify({ items: empty ? [] : backendPhotos }))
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
        close: () => new Promise((done) => server.close(done))
      })
    })
  })
}

function runAstroBuild(env) {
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

function readDist(relativePath) {
  return readFileSync(join(distDir, relativePath), 'utf8')
}

function listHtmlFiles(dir) {
  const files = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) files.push(...listHtmlFiles(full))
    else if (name.endsWith('.html')) files.push(full)
  }
  return files
}

test('配置 ADMIN_API_BASE：后台中文源覆盖本地、英文有译文用译文、无译文回退中文', async () => {
  const server = await startFakeAdminApi()
  try {
    await runAstroBuild({ ADMIN_API_BASE: server.baseUrl })
  } finally {
    await server.close()
  }

  assert.ok(server.requests.includes('/api/site/posts'), '构建期应请求 /api/site/posts')
  assert.ok(server.requests.includes('/api/site/friends'), '构建期应请求 /api/site/friends')
  assert.ok(server.requests.includes('/api/site/photos'), '构建期应请求 /api/site/photos')
  assert.ok(
    !server.requests.some((url) => url.startsWith('/api/site/settings')),
    '构建期不应再请求已移除的 /api/site/settings'
  )

  // 后台中文源覆盖本地同名文章；本地英文 Markdown 仍作为 /en/ 译文覆盖
  const zhArticle = readDist('posts/photography-journey/index.html')
  assert.ok(zhArticle.includes('后台中文源·摄影之路（验收）'), '中文文章页应使用后台中文源标题')
  assert.ok(zhArticle.includes('BACKEND_ZH_BODY'), '中文文章页应使用后台中文源正文')
  assert.ok(!zhArticle.includes('The Photography Journey: From Gear to Style'), '中文文章页不应出现英文译文标题')

  const enArticle = readDist('en/posts/photography-journey/index.html')
  assert.ok(enArticle.includes('The Photography Journey: From Gear to Style'), '英文文章页应使用本地英文译文标题')
  assert.ok(enArticle.includes('People often ask how I got into photography.'), '英文文章页应使用本地英文译文正文')
  assert.ok(!enArticle.includes('后台中文源·摄影之路（验收）'), '有英文译文时不应回退中文标题')

  // 本地没有 Markdown 的后台文章：中英文页面都生成，英文无译文时回退中文源
  const apiOnlyZh = readDist('posts/acceptance-api-only/index.html')
  assert.ok(apiOnlyZh.includes('仅后台文章（验收）'), '后台新文章应生成中文页面')
  assert.ok(apiOnlyZh.includes('API_ONLY_BODY_MARKER'), '后台新文章中文页面应含后台正文')

  assert.ok(existsSync(join(distDir, 'en/posts/acceptance-api-only/index.html')), '无英文译文也应生成 /en/ 文章页面')
  const apiOnlyEn = readDist('en/posts/acceptance-api-only/index.html')
  assert.ok(apiOnlyEn.includes('<html lang="en"') || apiOnlyEn.includes('lang="en"'), '英文页面应标记 en 语言')
  assert.ok(apiOnlyEn.includes('仅后台文章（验收）'), '无英文译文时 /en/ 页面应回退中文源标题')
  assert.ok(apiOnlyEn.includes('API_ONLY_BODY_MARKER'), '无英文译文时 /en/ 页面应回退中文源正文')
  assert.ok(
    apiOnlyEn.includes('rel="alternate" hreflang="zh-CN"') &&
      apiOnlyEn.includes('rel="alternate" hreflang="en"') &&
      apiOnlyEn.includes('rel="alternate" hreflang="x-default"'),
    '回退中文的英文文章页仍应输出各语言 hreflang'
  )
  assert.ok(
    apiOnlyEn.includes('https://www.qianqianlulu.cn/en/posts/acceptance-api-only/'),
    '英文回退页应输出英文 canonical'
  )

  // 英文文章列表同时包含有译文的文章与回退中文的文章
  const enList = readDist('en/posts/index.html')
  assert.ok(enList.includes('The Photography Journey: From Gear to Style'), '英文列表应含译文文章')
  assert.ok(enList.includes('仅后台文章（验收）'), '英文列表应含回退中文的文章')

  // 假后台友链应写入页面；历史非中文行即使接口返回也不应出现在站点
  const homeHtml = readDist('index.html')
  assert.ok(homeHtml.includes('验收友链 ACCEPT_FRIEND'), '友链应写入页面')
  const leaked = listHtmlFiles(distDir).filter((file) => readFileSync(file, 'utf8').includes('LEGACY_EN_ROW_SHOULD_NOT_APPEAR'))
  assert.deepEqual(leaked, [], '历史非中文行不应出现在任何页面')

  // 作品集照片来自后台 /api/site/photos：首页、作品集、关于页、OG 默认图均使用后端绝对 URL 并渲染 sources
  const galleryHtml = readDist('gallery/index.html')
  const aboutHtml = readDist('about/index.html')
  for (const [label, html, files] of [
    ['首页', homeHtml, ['photo-01-2k.avif', 'photo-01-2k.webp']],
    ['作品集', galleryHtml, ['photo-01-2k.avif', 'photo-01-2k.webp', 'photo-webp-only-2k.webp']],
    ['关于页', aboutHtml, ['photo-09-2k.avif', 'photo-09-2k.webp', 'photo-20-2k.webp', 'photo-04-2k.webp']]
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
  assert.match(
    aboutHtml,
    /<source[^>]*type="image\/avif"[^>]*srcset="https:\/\/api\.example\.test\/api\/site\/uploads\/photo-09-2k\.avif"/i,
    '关于页应渲染 avif source'
  )
  assert.ok(
    galleryHtml.includes(`${backendUploadBase}/photo-webp-only-2k.webp`) &&
      !galleryHtml.includes('photo-webp-only-2k.avif'),
    '只有 webp source 的新照片应正常渲染'
  )
  assert.ok(
    homeHtml.includes(`${backendUploadBase}/photo-01-4k.webp`),
    '默认 og:image 应使用首张照片的 4k src'
  )
  assert.ok(
    !galleryHtml.includes('"/photos/') && !homeHtml.includes('"/photos/') && !aboutHtml.includes('"/photos/'),
    '页面不应再引用静态 /photos/ 路径'
  )

  // 英文页面同样使用后端照片；作品集 sources 保持后台数组顺序；JSON-LD ImageGallery 跟随后台排序
  const enHome = readDist('en/index.html')
  const enGallery = readDist('en/gallery/index.html')
  for (const [label, html] of [
    ['英文首页', enHome],
    ['英文作品集', enGallery]
  ]) {
    assert.ok(html.includes(`${backendUploadBase}/photo-01-2k.avif`), `${label}应使用后端照片 avif source`)
    assert.ok(html.includes(`${backendUploadBase}/photo-webp-only-2k.webp`), `${label}应包含仅 webp 的新照片`)
  }
  assert.ok(
    enHome.includes(`${backendUploadBase}/photo-01-4k.webp`),
    '英文首页默认 og:image 应使用首张照片的 4k src'
  )

  const firstPicture = [...galleryHtml.matchAll(/<picture>([\s\S]*?)<\/picture>/g)]
    .map((match) => match[1])
    .find((block) => block.includes(`${backendUploadBase}/photo-01-2k.avif`))
  assert.ok(firstPicture, '作品集应包含 photo-01 的 <picture> 卡片')
  const avifIndex = firstPicture.indexOf('type="image/avif"')
  const webpIndex = firstPicture.indexOf('type="image/webp"')
  assert.ok(
    avifIndex >= 0 && webpIndex > avifIndex,
    '作品集卡片 sources 应按后台数组顺序（avif 在 webp 前）渲染'
  )

  const ldBlocks = [
    ...galleryHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)
  ].map((match) => JSON.parse(match[1]))
  const galleryLd = ldBlocks.find((item) => item['@type'] === 'ImageGallery')
  assert.ok(galleryLd, '作品集页应输出 ImageGallery JSON-LD')
  assert.equal(galleryLd.numberOfItems, backendPhotos.length, 'ImageGallery.numberOfItems 应等于照片总数')
  assert.deepEqual(
    galleryLd.image,
    backendPhotos.map((photo) => `${backendUploadBase}/${photo.id}-2k.webp`),
    'ImageGallery JSON-LD image 应按后台 sortOrder 顺序使用 2k src'
  )
})

test('假后台返回 503 时构建仍成功并回退本地中文源，英文译文覆盖继续生效', async () => {
  const server = await startFakeAdminApi({ fail: true })
  try {
    await runAstroBuild({ ADMIN_API_BASE: server.baseUrl })
  } finally {
    await server.close()
  }

  assert.ok(server.requests.includes('/api/site/posts'), '后台不可用时仍应尝试请求文章接口')
  assert.ok(server.requests.includes('/api/site/friends'), '后台不可用时仍应尝试请求友链接口')
  assert.ok(server.requests.includes('/api/site/photos'), '后台不可用时仍应尝试请求照片接口')

  const localZhRaw = readFileSync(join(root, 'src/content/posts/photography-journey-zh.md'), 'utf8')
  const localZhTitle = /^title:\s*'(.+)'$/m.exec(localZhRaw)?.[1]
  assert.ok(localZhTitle, '应能读取本地中文源标题')

  const zhArticle = readDist('posts/photography-journey/index.html')
  assert.ok(zhArticle.includes(localZhTitle), '后台失败时应回退本地中文源标题')
  assert.ok(!zhArticle.includes('BACKEND_ZH_BODY'), '后台失败时不应出现假后台正文')

  const enArticle = readDist('en/posts/photography-journey/index.html')
  assert.ok(enArticle.includes('The Photography Journey: From Gear to Style'), '回退本地源时英文译文覆盖仍应生效')
  assert.ok(!enArticle.includes('后台中文源·摄影之路（验收）'), '回退本地源时不应出现假后台标题')

  assert.ok(!existsSync(join(distDir, 'posts/acceptance-api-only/index.html')), '后台失败时不应生成仅后台文章')

  // 照片接口失败回退空数组：页面仍构建成功，显示空态/省略配图，OG 回退本地封面
  assert.ok(readDist('gallery/index.html').includes('还没有照片'), '照片为空时作品集应显示空态')
  assert.ok(readDist('index.html').includes('还没有照片'), '照片为空时首页应显示空态')
  const aboutHtml = readDist('about/index.html')
  assert.ok(aboutHtml.includes('摄影之路'), '照片为空时关于页仍应正常渲染摄影之路')
  assert.ok(
    aboutHtml.includes('https://www.qianqianlulu.cn/projects/nikki-cover.webp'),
    '照片为空时默认 og:image 应回退本地封面'
  )
  assert.ok(!existsSync(join(distDir, 'photos')), '构建产物不应包含静态 photos 目录')
})

test('后台可达但友链与文章均为空：/links/ 与 /en/links/ 生成且侧栏仍提供申请友链入口', async () => {
  const server = await startFakeAdminApi({ empty: true })
  try {
    await runAstroBuild({ ADMIN_API_BASE: server.baseUrl })
  } finally {
    await server.close()
  }

  assert.ok(server.requests.includes('/api/site/posts'), '构建期应请求文章接口')
  assert.ok(server.requests.includes('/api/site/friends'), '构建期应请求友链接口')
  assert.ok(server.requests.includes('/api/site/photos'), '构建期应请求照片接口')

  // 后台返回 200 空文章列表时以后台为准，不回退本地 Markdown
  assert.ok(!existsSync(join(distDir, 'posts/photography-journey/index.html')), '空文章列表时不应回退生成本地文章页')
  assert.ok(readDist('gallery/index.html').includes('还没有照片'), '空照片列表时作品集应显示空态')
  assert.ok(readDist('index.html').includes('还没有照片'), '空照片列表时首页应显示空态')

  const zhLinks = readDist('links/index.html')
  assert.ok(zhLinks.includes('data-friend-application'), '中文友链页应包含申请表单组件')
  for (const field of ['name', 'url', 'description', 'avatar', 'honeypot']) {
    assert.ok(zhLinks.includes(`name="${field}"`), `中文申请表单应包含字段 ${field}`)
  }
  assert.ok(zhLinks.includes('/api/site/friend-applications'), '中文友链页应引用公开申请接口')
  assert.ok(zhLinks.includes('请先在贵站挂上本站友链'), '中文友链页应说明先挂本站友链的要求')
  assert.ok(zhLinks.includes('提交时会自动检测'), '中文友链页应说明提交时自动检测')
  assert.ok(zhLinks.includes('https://www.qianqianlulu.cn/'), '中文友链页应展示本站地址')
  assert.ok(zhLinks.includes('https://www.qianqianlulu.cn/favicon.svg'), '中文友链页应展示本站头像地址')
  assert.ok(zhLinks.includes('还没有友链'), '无友链时中文友链页应显示空态')

  const enLinks = readDist('en/links/index.html')
  assert.ok(enLinks.includes('data-friend-application'), '英文友链页应包含申请表单组件')
  assert.ok(enLinks.includes('Apply for a Link Exchange'), '英文友链页应使用英文语言包标题')
  assert.ok(
    enLinks.includes('Please add a link to this site on your website first.'),
    '英文友链页应说明先挂本站友链的要求'
  )
  assert.ok(enLinks.includes('https://www.qianqianlulu.cn/favicon.svg'), '英文友链页应展示本站头像地址')

  // 侧栏友链卡片始终展示：无友链时仍有「申请友链」入口，并按语言前缀指向 /links/ 或 /en/links/
  for (const [page, href, label] of [
    ['index.html', '/links/', '申请友链'],
    ['en/index.html', '/en/links/', 'Apply for a link']
  ]) {
    const html = readDist(page)
    assert.ok(html.includes('还没有友链') || html.includes('No links yet'), `${page} 应显示无友链空态`)
    const escapedHref = href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    assert.match(
      html,
      new RegExp(`<a[^>]*href="${escapedHref}"[^>]*>\\s*${label}`),
      `${page} 侧栏应有指向 ${href} 的「${label}」入口`
    )
  }
})
