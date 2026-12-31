import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { chromium, firefox, webkit } from 'playwright'
import { startSsrServer } from '../lib/ssr-server.mjs'
import { galleryFixture } from './gallery.mjs'
import { meowTests } from './meow.mjs'
import { continuityTests } from './continuity.mjs'
import { mediaContinuityTests } from './media-continuity.mjs'
import { navigationTests } from './navigation.mjs'
import { feedbackTests } from './feedback.mjs'

let site, gallery
before(async () => {
  site = await startSsrServer({ env: { ADMIN_API_BASE: '' } })
  gallery = await galleryFixture()
})
after(async () => Promise.all([site?.stop(), gallery?.stop()]))

const engines = [chromium, firefox, webkit].filter(engine =>
  !process.env.BROWSER_ENGINE || process.env.BROWSER_ENGINE === engine.name())
assert.ok(engines.length, 'BROWSER_ENGINE 应为 chromium、firefox 或 webkit')
for (const engine of engines) {
  describe(engine.name(), () => {
    let browser, server
    before(async () => {
      if (process.platform === 'win32' && engine === webkit) {
        // Windows 上 WebKit 的网络子进程可能保留管道句柄，主进程退出后
        // Playwright 仍等不到 close。只在本次浏览器退出后释放它的管道。
        server = await engine.launchServer({ host: '127.0.0.1' })
        const child = server.process()
        child.once('exit', () => {
          for (const pipe of child.stdio) pipe?.destroy()
        })
        browser = await engine.connect(server.wsEndpoint())
      } else {
        browser = await engine.launch()
      }
    })
    after(async () => {
      try { await browser?.close() } finally { await server?.close() }
    })

    async function visit(t, path, options = {}, prepare = async () => {}, waitUntil = 'load') {
      const page = await browser.newPage({ baseURL: site.baseUrl, ...options })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      t.after(async () => {
        await page.close()
        assert.deepEqual(errors, [], '浏览器运行异常')
      })
      page.setDefaultTimeout(8000)
      page.setDefaultNavigationTimeout(30000)
      // 隔离统计、外部头像和公开表单。绝不请求真实后台。
      await page.route('**/*', route => {
        const url = new URL(route.request().url())
        if (url.pathname.startsWith('/api/site/')) return route.fulfill({ json: { items: [], views: 1 } })
        return url.origin === (options.baseURL ?? site.baseUrl) ? route.continue() : route.abort()
      })
      await prepare(page)
      await page.goto(path, { waitUntil })
      return page
    }

    meowTests(visit)
    continuityTests(visit, () => gallery.baseUrl, engine.name())
    mediaContinuityTests(visit, () => gallery.baseUrl, engine.name())
    navigationTests(visit, engine.name(), () => gallery.baseUrl)
    feedbackTests(visit, engine.name())

    test('搜索结果存在时，键盘仍能关闭、立即重开并正确还原焦点与滚动', async t => {
      const page = await visit(t, '/posts/')
      const trigger = page.locator('[data-search-open]')
      const input = page.getByRole('combobox')
      await trigger.focus()
      await page.keyboard.press('Control+k')
      await input.fill('摄影')
      await page.getByRole('option').first().waitFor()
      await page.keyboard.press('ArrowDown')
      assert.ok(await input.getAttribute('aria-activedescendant'))
      await page.locator('[data-search-close]').focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => document.querySelector('[data-search-open]')?.ariaExpanded === 'false')
      assert.equal(new URL(page.url()).pathname, '/posts/')
      await page.keyboard.press('Control+k')
      await input.waitFor()
      assert.equal(await input.inputValue(), '')
      await input.fill('摄影')
      await page.getByRole('option').first().waitFor()
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => document.activeElement?.hasAttribute('data-search-open'))
      assert.equal(await page.evaluate(() => document.body.style.overflow), '')
      assert.equal(await page.getByRole('dialog').count(), 0)
      const height = await trigger.evaluate(button => {
        button.click()
        return document.getElementById('search-results').offsetHeight
      })
      assert.equal(height, 0, '重新打开空白搜索时不保留上一轮结果的高度')
    })

    test('搜索在组词时保留结果，确认后只调整结果区，连续改词仍平滑收束', async t => {
      const page = await visit(t, '/posts/', { viewport: { width: 1440, height: 900 } })
      await page.keyboard.press('Control+k')
      const input = page.getByRole('combobox')
      await input.fill('摄影')
      await page.getByRole('option').first().waitFor()
      const frames = await input.evaluate(async field => {
        const panel = field.closest('dialog').firstElementChild
        const list = document.getElementById(field.getAttribute('aria-controls'))
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
        const settle = async () => {
          await document.fonts.ready
          await Promise.allSettled(panel.getAnimations({ subtree: true }).map(a => a.finished))
          await frame()
        }
        const type = (value, isComposing = false) => {
          field.value = value
          field.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }))
        }
        await settle()
        const first = list.querySelector('a')
        const start = [field.getBoundingClientRect().top, panel.offsetHeight]
        field.dispatchEvent(new CompositionEvent('compositionstart'))
        type('sheying', true)
        const kept = first.isConnected
        field.value = '摄'
        field.dispatchEvent(new CompositionEvent('compositionend'))
        type('摄')
        const heights = []
        for (let i = 0; i < 8; i++) {
          await frame()
          heights.push(panel.offsetHeight)
        }
        await settle()
        const end = [field.getBoundingClientRect().top, panel.offsetHeight]
        const reused = first.isConnected
        type('qzzzzzz')
        await frame()
        type('摄影')
        await settle()
        return { start, end, heights, kept, reused, last: panel.offsetHeight }
      })
      assert.ok(frames.kept && frames.reused, '候选词不清空结果，同一篇文章保留原链接')
      assert.equal(frames.start[0], frames.end[0], '结果增减时输入框保持原位')
      assert.ok(frames.heights.some(h => h > frames.start[1] && h < frames.end[1]), '存在过渡帧')
      assert.equal(frames.start[1], frames.last, '连续收缩与展开后高度正确')
      await page.keyboard.press('ArrowDown')
      assert.ok(await input.getAttribute('aria-activedescendant'))
    })

    test('整页切换主题时不叠加局部换色，滚动位置和当前选择不变', async t => {
      const page = await visit(t, '/', { colorScheme: 'light' })
      const result = await page.evaluate(async () => {
        await document.fonts.ready
        scrollTo({ top: 245, behavior: 'instant' })
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const top = scrollY
        document.querySelector('#theme-toggle').click()
        const view = document.activeViewTransition
        if (view) await view.ready
        const colors = document.getAnimations().filter(animation =>
          animation instanceof CSSTransition && /color|shadow/.test(animation.transitionProperty)).length
        if (view) await view.finished
        return { samePosition: Math.abs(scrollY - top) < 2, layered: view ? colors : 0,
          dark: document.documentElement.classList.contains('dark'), current: document.querySelector('.site-nav [aria-current]').pathname }
      })
      assert.deepEqual(result, { samePosition: true, layered: 0, dark: true, current: '/' })
    })

    test('移动菜单可以反向开合，减少动态效果时按钮不缩放，主题连点后保持最终选择', async t => {
      const page = await visit(t, '/en/posts/', { viewport: { width: 390, height: 844 }, colorScheme: 'light' })
      const summary = page.locator('.mobile-menu summary')
      await summary.focus()
      for (let i = 0; i < 3; i++) await page.keyboard.press('Enter')
      await page.locator('.mobile-menu nav').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('.mobile-menu nav').waitFor({ state: 'hidden' })
      assert.ok(await summary.evaluate(element => element === document.activeElement))
      const theme = page.locator('#theme-toggle')
      await theme.focus()
      await page.keyboard.down('Space')
      assert.equal(await theme.getAttribute('data-kb-press'), 'true')
      await summary.focus()
      await page.keyboard.up('Space')
      assert.equal(await theme.getAttribute('data-kb-press'), null)
      await page.locator('#theme-toggle[data-glow]').waitFor({ state: 'detached' })
      await theme.evaluate(button => { button.click(); button.click(); button.click() })
      await page.waitForFunction(() => localStorage.getItem('qianlu.theme') === 'dark')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await theme.focus()
      await page.keyboard.down('Space')
      assert.ok(await theme.evaluate(button => ['none', '1'].includes(getComputedStyle(button).scale)))
      assert.equal(await theme.evaluate(button => button.getAnimations().length), 0)
      assert.equal(await theme.getAttribute('data-glow'), null)
      await page.keyboard.up('Space')
      await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
      await page.reload()
      assert.equal(await page.evaluate(() => localStorage.getItem('qianlu.theme')), 'light')
    })

    test('React 加载失败时标题在 HTML 就绪时可见，主按钮能定位到三个开源项目', async t => {
      const page = await visit(t, '/', {}, async page => {
        await page.route('**/*.js', route => route.abort())
        await page.addInitScript(() => {
          document.addEventListener('DOMContentLoaded', () => {
            const title = document.querySelector('h1')
            const style = getComputedStyle(title)
            window.titleVisible = style.visibility === 'visible' && Number(style.opacity) > 0
          })
        })
      })
      assert.ok(await page.evaluate(() => window.titleVisible))
      await page.locator('.hero-btn-primary').click()
      assert.equal(new URL(page.url()).hash, '#tools')
      assert.equal(await page.locator('#tools article[data-project] .primary-link').count(), 3)
      assert.equal(await page.locator('#journey h3').count(), 4)
    })

    for (const [prefix, width, height] of [['', 1440, 900], ['/en', 390, 844]]) {
      test('首页项目区的键盘定位、封面布局和独立链接 ' + prefix + '/ @ ' + width, async t => {
        const page = await visit(t, prefix + '/', {
          viewport: { width, height }, colorScheme: prefix ? 'dark' : 'light', reducedMotion: 'reduce'
        })
        await page.evaluate(() => document.fonts.ready)
        await page.locator('.hero-btn-primary').press('Enter')
        const tools = page.locator('#tools:target')
        await tools.waitFor()
        const layout = await tools.evaluate(section => {
          const bounds = el => el.getBoundingClientRect()
          const cards = [...section.querySelectorAll('article[data-project]')]
          return {
            offset: bounds(section).top - parseFloat(getComputedStyle(section).scrollMarginTop),
            titleVisible: bounds(section.querySelector('h2')).top >= bounds(document.querySelector('.site-header')).bottom,
            overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
            boxes: cards.map(card => bounds(card).toJSON())
          }
        })
        assert.ok(Math.abs(layout.offset) < 2 && layout.titleVisible, '项目标题应定位到导航栏下方')
        assert.equal(layout.overflow, 0)
        assert.equal(layout.boxes.length, 3)
        const [album, picker, doctor] = layout.boxes
        if (width === 1440) {
          assert.ok(album.right <= Math.min(picker.left, doctor.left) && picker.bottom <= doctor.top)
          assert.ok(album.top < picker.bottom && album.bottom > doctor.top, '喵星图应在左侧跨两行')
        } else {
          assert.ok(album.bottom <= picker.top && picker.bottom <= doctor.top, '窄屏应按顺序纵向排布')
        }
        // 仅验证点击命中，避免向真实仓库或站外服务发起请求。
        const links = tools.locator('a.primary-link, a[target="_blank"]')
        assert.equal(await links.count(), 9)
        for (const link of await links.all()) {
          await link.focus()
          assert.ok(await link.evaluate(el => el === document.activeElement))
          await link.click({ trial: true })
        }
        const covers = tools.locator('[data-preview-cover] img')
        assert.equal(await covers.count(), 3)
        await covers.evaluateAll(images => Promise.all(images.map(img => img.decode())))
        const flash = tools.locator('[data-project="flashgaze"] .primary-link')
        await flash.click()
        await page.waitForURL('**' + prefix + '/tools/flashgaze/')
        await page.locator('[data-project-flow="flashgaze"]').waitFor()
        await page.goBack()
        await tools.waitFor()
        // Back can restore the previous scroll position or revisit the #tools fragment.
        await page.waitForFunction(() => {
          const section = document.querySelector('#tools:target')
          const rect = section.querySelector('[data-project="flashgaze"] .primary-link').getBoundingClientRect()
          const anchorOffset = section.getBoundingClientRect().top - parseFloat(getComputedStyle(section).scrollMarginTop)
          return Math.abs(anchorOffset) < 2 || (rect.bottom > 0 && rect.top < innerHeight)
        })
      })
    }

    test('项目封面失效后保留用途、源码和详情链接，关于页收起空图', async t => {
      const page = await visit(t, '/#tools', {
        viewport: { width: 768, height: 1024 }, reducedMotion: 'reduce'
      }, page => page.route('**/projects/flashgaze-cover.webp', route => route.abort()))
      const project = page.locator('[data-project="flashgaze"]')
      await project.scrollIntoViewIfNeeded()
      await project.locator('[data-image-error] svg').waitFor()
      await project.locator('a[href="https://github.com/QianQianLuLu1/FlashGaze"]').click({ trial: true })
      await project.locator('.primary-link').click()
      await page.waitForURL('**/tools/flashgaze/')
      await page.goto('/about/')
      const guide = page.locator('[data-about-project="flashgaze"]')
      await guide.locator('[data-image-error]').waitFor({ state: 'attached' })
      assert.equal(await guide.locator('[data-image-frame]').isVisible(), false)
      assert.ok(await guide.locator('p').isVisible())
      assert.equal(await guide.getAttribute('href'), 'https://github.com/QianQianLuLu1/FlashGaze')
    })

    test('从已显示的缩略图打开灯箱，即使后续请求挂起也不出现空白帧', async t => {
      const page = await visit(t, '/gallery/', { baseURL: gallery.baseUrl })
      const opener = page.locator('astro-island:not([ssr]) [data-photo-id="city"] button')
      await opener.locator('img').evaluate(img => img.decode())
      let release
      const hold = new Promise(resolve => { release = resolve })
      t.after(release)
      await page.route(/\/bg\/night\.webp(\?|$)/, async route => {
        await hold
        await route.continue()
      })
      await opener.click()
      const dialog = page.getByRole('dialog')
      const blank = await dialog.evaluate(async el => {
        for (let i = 0; i < 8; i++) {
          await new Promise(resolve => requestAnimationFrame(resolve))
          const layers = [...el.querySelectorAll('img, canvas')]
          if (!layers.some(layer => (layer.naturalWidth ?? layer.width) > 0 && layer.offsetWidth &&
            +getComputedStyle(layer).opacity > .95)) return true
        }
        return false
      })
      release()
      assert.equal(blank, false)
      await dialog.locator('img[data-ready="true"]').first().waitFor()
      assert.equal(await dialog.locator('canvas').count(), 0)
    })

    test('灯箱横竖图切换时控制条稳定，弱网有预览，快捷键不打开第二个弹窗', async t => {
      let release
      const delayed = new Promise(resolve => { release = resolve })
      t.after(release)
      const page = await visit(t, '/gallery/', { baseURL: gallery.baseUrl, viewport: { width: 1440, height: 900 } },
        async page => {
          // 让浏览器实际解码一张竖图，不依赖图库中声明的宽高。
          await page.route('**/bg/day.webp', route => route.fulfill({
            contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200"><rect width="800" height="1200" fill="teal"/></svg>'
          }))
          await page.route('**/*?large=afternoon', async route => {
            await delayed
            await route.fulfill({ status: 503 })
          })
        })
      const opener = page.locator('[data-photo-id="city"] button')
      await page.locator('astro-island:not([ssr]) [data-gallery-grid]').waitFor()
      await opener.focus()
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog')
      const next = dialog.getByRole('button', { name: '下一张' })
      await next.waitFor()
      const settle = () => dialog.evaluate(async el => {
        await new Promise(resolve => requestAnimationFrame(resolve))
        await Promise.allSettled(el.getAnimations({ subtree: true })
          .filter(a => Number.isFinite(a.effect.getTiming().iterations)).map(a => a.finished))
      })
      await settle()
      const start = await next.boundingBox()
      const controls = await next.evaluate(button => button.parentElement.getBoundingClientRect().x)
      await next.focus()
      await page.keyboard.press('Enter')
      await page.waitForURL('**/#photo=afternoon')
      await settle()
      const end = await next.boundingBox()
      assert.ok(Math.abs(start.x - end.x) < 1 && Math.abs(start.y - end.y) < 1, '连续换图时按钮保持原位')
      assert.equal(await next.evaluate(button => button.parentElement.getBoundingClientRect().x), controls, '有无拍摄信息时控制条均稳定')
      await page.waitForFunction(() => [...document.querySelectorAll('dialog[open] img')]
        .some(image => image.currentSrc.endsWith('/bg/day.webp') && image.naturalWidth))
      const preview = dialog.locator('img[src="/bg/day.webp"]')
      assert.ok(await preview.evaluate(image => {
        const frame = image.closest('.viewer-image').getBoundingClientRect()
        const photo = image.getBoundingClientRect()
        return image.naturalHeight > image.naturalWidth &&
          Math.abs(frame.width - photo.width) < 1 && Math.abs(frame.height - photo.height) < 1 &&
          getComputedStyle(image).objectFit === 'contain'
      }), '预览图始终在取景框内完整显示')
      release()
      await page.waitForFunction(() => document.querySelectorAll('dialog[open] img').length === 1)
      await page.keyboard.press('Control+k')
      assert.equal(await page.locator('[data-search-open]').getAttribute('aria-expanded'), 'false')
      await page.keyboard.press('ArrowLeft')
      await page.keyboard.press('ArrowLeft')
      assert.equal(new URL(page.url()).hash, '#photo=last')
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(new URL(page.url()).hash, '')
      assert.ok(await opener.evaluate(el => document.activeElement === el))
    })

    test('下一张预览和高清图都在加载时保留上一帧，迟到的请求不能覆盖新选择', async t => {
      let release
      const delayed = new Promise(resolve => { release = resolve })
      t.after(release)
      const page = await visit(t, '/gallery/#photo=city', { baseURL: gallery.baseUrl }, async page => {
        await page.route(/\/bg\/day\.webp(\?|$)/, async route => {
          await delayed
          await route.continue()
        })
      }, 'domcontentloaded')
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: '下一张' }).waitFor()
      await page.waitForFunction(() => document.querySelector('dialog[open] img[data-ready="true"]'))
      await page.keyboard.press('ArrowRight')
      await page.waitForURL('**/#photo=afternoon', { waitUntil: 'commit' })
      const oldVisible = await dialog.evaluate(async el => {
        const end = performance.now() + 400
        while (performance.now() < end) await new Promise(resolve => requestAnimationFrame(resolve))
        return Array.from(el.querySelectorAll('img')).some(image => image.currentSrc.includes('night.webp') &&
          image.naturalWidth && Number(getComputedStyle(image).opacity) > .8 &&
          Number(getComputedStyle(image.closest('.viewer-slide')).opacity) > .8)
      })
      assert.ok(oldVisible, '等待下一张时应保留已解码的城市照片')
      await page.keyboard.press('ArrowRight')
      await page.waitForURL('**/#photo=lights', { waitUntil: 'commit' })
      release()
      await page.waitForFunction(() => document.querySelectorAll('.viewer-slide').length === 1 &&
        document.querySelector('.viewer-slide img[data-ready="true"]')?.currentSrc.includes('flashgaze'))
      assert.match(await dialog.getAttribute('aria-label'), /lights/)
    })

    test('灯箱在同一帧内连续翻页时也按操作次数前进，回退只保留一个历史位置', async t => {
      const page = await visit(t, '/gallery/#photo=city', { baseURL: gallery.baseUrl })
      const next = page.getByRole('dialog').getByRole('button', { name: '下一张' })
      const length = await next.evaluate(button => {
        const start = history.length
        for (let i = 0; i < 3; i++) button.click()
        return start
      })
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
      assert.equal(new URL(page.url()).hash, '#photo=last')
      assert.equal(await page.evaluate(() => history.length), length)
      await page.waitForFunction(() => document.querySelectorAll('.viewer-slide').length === 1 &&
        document.querySelector('.viewer-slide img[data-ready="true"]')?.currentSrc.includes('nikki-cover'))
      await page.keyboard.press('ArrowRight')
      assert.equal(new URL(page.url()).hash, '#photo=city')
    })

    test('灯箱按当前照片的位置收起，原始按钮接回键盘焦点', async t => {
      const page = await visit(t, '/gallery/', { baseURL: gallery.baseUrl, viewport: { width: 1440, height: 900 } })
      await page.locator('astro-island:not([ssr]) [data-gallery-grid]').waitFor()
      const opener = page.locator('[data-photo-id="city"] button')
      await opener.focus()
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: '下一张' }).click()
      await page.waitForURL('**/#photo=afternoon')
      await page.waitForFunction(() => document.querySelectorAll('.viewer-slide').length === 1 &&
        document.querySelector('.viewer-slide img[data-ready="true"]'))
      const distance = await dialog.evaluate(async el => {
        const image = el.querySelector('.viewer-image')
        const opener = document.querySelector('[data-photo-id="afternoon"] button')
        const center = el => {
          const { x, y, width, height } = el.getBoundingClientRect()
          return [x + width / 2, y + height / 2]
        }
        await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished))
        const point = center(opener)
        el.querySelector('.viewer-close').click()
        for (const a of el.getAnimations({ subtree: true })) {
          a.pause()
          a.currentTime = a.effect.getTiming().duration * .999
        }
        const end = center(image)
        el.getAnimations({ subtree: true }).forEach(a => a.play())
        return Math.hypot(point[0] - end[0], point[1] - end[1])
      })
      assert.ok(distance < 5, '应缩回第二张图，实际偏移 ' + distance + 'px')
      await dialog.waitFor({ state: 'hidden' })
      assert.ok(await opener.evaluate(el => el === document.activeElement))
    })

    test('灯箱外框淡出后在图片归位前不会重新闪现', async t => {
      const page = await visit(t, '/gallery/', { baseURL: gallery.baseUrl })
      await page.locator('astro-island:not([ssr]) [data-photo-id="city"] button').click()
      await page.waitForFunction(() => document.querySelector('.viewer-slide img[data-ready="true"]'))
      const opacity = await page.getByRole('dialog').evaluate(async el => {
        const panel = el.querySelector('.photo-viewer')
        await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished))
        panel.querySelector('.viewer-close').click()
        const photo = panel.querySelector('.viewer-image').getAnimations()[0]
        photo.pause()
        photo.currentTime = photo.effect.getTiming().duration * .92
        const header = panel.querySelector('header')
        await Promise.allSettled(header.getAnimations().map(a => a.finished))
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const value = Number(getComputedStyle(header).opacity)
        photo.play()
        return value
      })
      assert.ok(opacity < .05, '关闭末帧工具栏透明度为 ' + opacity)
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
    })

    test('直达照片的预览损坏时继续尝试高清图，并可切换或退出', async t => {
      const page = await visit(t, '/gallery/#photo=city', { baseURL: gallery.baseUrl },
        page => page.route('**/bg/night.webp', route => route.abort()))
      await page.locator('astro-island:not([ssr]) [data-gallery-grid]').waitFor()
      const dialog = page.getByRole('dialog')
      await dialog.locator('img[data-ready="true"][src*="large=city"]').waitFor({ timeout: 3000 })
      assert.equal(await dialog.locator('[data-photo-preview]').count(), 0)
      await page.keyboard.press('ArrowRight')
      await page.waitForURL('**/#photo=afternoon')
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(new URL(page.url()).hash, '')
    })

    test('图库脚本还未就绪时可以直接关闭预览，水合后不再弹出', async t => {
      let release
      const delayed = new Promise(resolve => { release = resolve })
      t.after(release)
      const page = await visit(t, '/gallery/#photo=city', { baseURL: gallery.baseUrl },
        page => page.route('**/GalleryGrid.*.js', async route => {
          await delayed
          await route.continue()
        }), 'commit')
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: '关闭' }).click()
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(new URL(page.url()).hash, '')
      release()
      await page.locator('astro-island:not([ssr]) [data-gallery-grid]').waitFor()
      assert.equal(await dialog.count(), 0)
      assert.ok(await page.locator('h1').evaluate(el => document.activeElement === el))
    })

    test('首页照片直达时先展示可关闭的预览，慢速加载后沿用同一弹窗', async t => {
      const page = await visit(t, '/', { baseURL: gallery.baseUrl })
      const photo = page.locator('[data-home-photo]').first()
      const href = await photo.getAttribute('href')
      let release
      const delayed = new Promise(resolve => { release = resolve })
      t.after(release)
      await page.route('**/GalleryGrid.*.js', async route => {
        await delayed
        await route.continue()
      }, { times: 1 })
      await photo.click({ noWaitAfter: true })
      await page.waitForURL('**' + href, { waitUntil: 'commit' })
      const dialog = page.getByRole('dialog')
      await dialog.waitFor({ timeout: 2500 })
      const preview = await dialog.elementHandle()
      await page.waitForFunction(() => document.querySelector('dialog[open] img')?.naturalWidth)
      assert.equal(await dialog.getByRole('button', { name: '关闭' }).count(), 1)
      release()
      await dialog.getByRole('button', { name: '下一张' }).waitFor()
      assert.ok(await preview.evaluate(el => el.isConnected && el.open))
      assert.equal(await dialog.count(), 1)
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(new URL(page.url()).hash, '')
      assert.ok(await page.locator('h1').evaluate(el => document.activeElement === el))
    })

    test('图库筛选时离开的照片不再响应，快速改选不会残留重影或错误分类', async t => {
      const page = await visit(t, '/gallery/', { baseURL: gallery.baseUrl, viewport: { width: 1440, height: 900 } })
      await page.locator('astro-island:not([ssr]) [data-gallery-grid]').waitFor()
      const middle = await page.evaluate(async () => {
        const pick = key => document.querySelector('[data-category="' + key + '"]').click()
        const old = document.querySelector('[data-photo-id="afternoon"]')
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
        pick('night')
        await frame()
        const result = { visible: old.isConnected, interactive: false }
        old.querySelector('button').focus()
        result.interactive = old.contains(document.activeElement)
        for (const key of ['portrait', 'all', 'other', 'night']) { pick(key); await frame() }
        return result
      })
      assert.deepEqual(middle, { visible: true, interactive: false }, '退场照片留在画面但已离开 Tab 顺序')
      await page.waitForFunction(() => document.querySelectorAll('[data-photo-id]').length === 2)
      assert.deepEqual(await page.locator('[data-photo-id]').evaluateAll(els => els.map(el => el.dataset.photoId)), ['city', 'lights'])
      assert.ok(await page.locator('#site-footer').evaluate(el => el.getBoundingClientRect().top >= innerHeight - 1),
        '减少结果时页脚不会突然进入首屏')
      const last = page.locator('[data-photo-id="lights"] button')
      await last.focus()
      assert.ok(await last.evaluate(el => el === document.activeElement))
    })

    test('图库直达、拍摄信息、快速筛选、分类循环和运行时减少动效', async t => {
      const page = await visit(t, '/en/gallery/#photo=city', {
        baseURL: gallery.baseUrl, colorScheme: 'dark', viewport: { width: 390, height: 844 }, hasTouch: true
      })
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: 'Photo details' }).click()
      await dialog.getByRole('region').waitFor()
      await page.setViewportSize({ width: 844, height: 390 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await dialog.getByRole('button', { name: 'Close' }).click()
      await dialog.waitFor({ state: 'hidden' })
      assert.ok(await page.locator('h1').evaluate(el => el === document.activeElement))
      const filters = page.locator('[data-gallery-filters]')
      await filters.evaluate(root => {
        for (const key of ['portrait', 'other', 'all', 'night']) root.querySelector('[data-category="' + key + '"]').click()
      })
      await page.waitForFunction(() => document.querySelectorAll('[data-photo-id]').length === 2)
      assert.equal(await filters.locator('[aria-pressed="true"]').getAttribute('data-category'), 'night')
      await page.locator('[data-photo-id="city"] button').tap()
      await dialog.waitFor()
      await page.keyboard.press('ArrowLeft')
      assert.equal(new URL(page.url()).hash, '#photo=lights')
      await page.keyboard.press('ArrowRight')
      assert.equal(new URL(page.url()).hash, '#photo=city')
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      await page.locator('[data-category="other"]').tap()
      await page.locator('[data-photo-id="last"] button').tap()
      await dialog.waitFor()
      assert.equal(await dialog.getByRole('button', { name: 'Next photo' }).count(), 0)
    })

    test('侧栏和更新日志在重复操作及断点切换后保留正确展开状态', async t => {
      const page = await visit(t, '/', { viewport: { width: 390, height: 844 } })
      const toggle = page.locator('.sidebar-toggle')
      await toggle.evaluate(button => { button.click(); button.click(); button.click() })
      await page.locator('#home-sidebar-main').waitFor()
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.waitForFunction(() => document.querySelector('.sidebar-toggle').getAttribute('aria-controls') === 'home-sidebar-info')
      await toggle.click()
      await page.locator('#home-sidebar-info').waitFor({ state: 'hidden' })
      assert.equal(await page.locator('#home-sidebar-main').isVisible(), true)
      await page.goto('/tools/meowstarmap/#changelog')
      const entry = page.locator('[data-changelog] details').first()
      const summary = entry.locator('summary')
      await summary.evaluate(button => { button.click(); button.click(); button.click() })
      assert.equal(await summary.getAttribute('aria-expanded'), 'false')
      await entry.locator('.changelog-content').waitFor({ state: 'hidden' })
      await summary.focus()
      await page.keyboard.press('Space')
      await entry.locator('.changelog-content').waitFor()
      await entry.locator('[data-source-progress]').waitFor()
      assert.equal(await summary.getAttribute('aria-expanded'), 'true')
    })

    for (const [path, endpoint, first, second, value] of [
      ['/guestbook/', 'comments', 'nickname', 'content', '本地浏览器回归测试'],
      ['/en/links/', 'friend-applications', 'name', 'url', 'https://example.test/']
    ]) {
      test(path + ' 校验定位、提交等待、失败保留与 201 后重置', async t => {
        let attempts = 0, release
        const delayed = new Promise(resolve => { release = resolve })
        t.after(release)
        const page = await visit(t, path, { viewport: { width: 390, height: 844 } }, page =>
          page.route('**/api/site/' + endpoint, async route => {
            if (route.request().method() !== 'POST') return route.fulfill({ json: { items: [] } })
            attempts++
            if (attempts === 1) {
              await delayed
              return route.fulfill({ status: 400, json: { error: { message: 'Please retry' } } })
            }
            return route.fulfill({ status: 201, json: {} })
          }))
        const form = page.locator('form')
        const submit = form.locator('button[type=submit]')
        const field = name => form.locator('[name="' + name + '"]')
        await submit.click()
        assert.ok(await field(first).evaluate(el => el === document.activeElement && el.getAttribute('aria-invalid') === 'true'))
        assert.ok(await field(first).evaluate(el => {
          const rect = el.getBoundingClientRect()
          return rect.top >= document.querySelector('.site-header').getBoundingClientRect().bottom && rect.bottom <= innerHeight
        }), '首个错误字段应立即出现在导航栏下方')
        await field(first).fill('Visitor')
        await field(second).fill(value)
        const width = await submit.evaluate(button => button.offsetWidth)
        await submit.focus()
        await page.keyboard.press('Enter')
        await page.locator('form[aria-busy="true"]').waitFor()
        assert.ok(await submit.isDisabled())
        assert.equal(await submit.evaluate(button => button.offsetWidth), width)
        await form.evaluate(element => element.requestSubmit())
        release()
        await form.getByText('Please retry').waitFor()
        assert.equal(attempts, 1)
        assert.ok(await submit.evaluate(el => el === document.activeElement), '键盘提交失败后可直接重试')
        assert.equal(await field(second).inputValue(), value)
        await submit.click()
        await form.getByText(/审核|review/).waitFor()
        assert.equal(await field(second).inputValue(), '')
        assert.equal(await field(first).inputValue(), endpoint === 'comments' ? 'Visitor' : '')
        assert.equal(attempts, 2)
      })
    }

    test('动态复制按钮和侧栏共用键盘按压，移焦立刻复位，链接空格保留原生滚动', async t => {
      const page = await visit(t, '/posts/flashgaze-scoring-cli/', {}, page => page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } })
      }))
      const copy = page.locator('.code-copy-btn').first()
      await copy.focus()
      await page.keyboard.down('Space')
      const down = await copy.evaluate(async el => {
        await Promise.allSettled(el.getAnimations().map(a => a.finished))
        return parseFloat(getComputedStyle(el).scale)
      })
      assert.ok(down < 1 && down > .95, '代码复制按钮对键盘有明确的按下反馈')
      await page.locator('#theme-toggle').focus()
      await page.keyboard.up('Space')
      assert.equal(await copy.getAttribute('data-kb-press'), null)
      const copied = await copy.evaluate(async el => {
        const width = el.offsetWidth
        el.click()
        await new Promise(resolve => requestAnimationFrame(resolve))
        const icons = [...el.querySelectorAll('svg')]
        const animated = icons.some(icon => icon.getAnimations().length)
        await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished))
        return { animated, stable: width === el.offsetWidth, text: el.innerText.trim() }
      })
      assert.deepEqual(copied, { animated: true, stable: true, text: '已复制' })
      await page.goto('/')
      const toggle = page.locator('.sidebar-toggle')
      await toggle.focus()
      await page.keyboard.down('Space')
      assert.equal(await toggle.getAttribute('data-kb-press'), 'true')
      await page.keyboard.up('Space')
      assert.equal(await toggle.getAttribute('data-kb-press'), null)
      await page.locator('.hero-btn-primary').focus()
      await page.keyboard.down('Space')
      assert.equal(await page.locator('.hero-btn-primary').getAttribute('data-kb-press'), null)
      await page.keyboard.up('Space')
    })

    test('窄屏文章标签和复制操作有足够触控空间，英文成败提示不挤动布局', async t => {
      const page = await visit(t, '/en/posts/flashgaze-scoring-cli/', { viewport: { width: 375, height: 812 }, hasTouch: true },
        page => page.addInitScript(() => {
          let attempts = 0
          Object.defineProperty(navigator, 'clipboard', { value: {
            writeText: async () => { if (++attempts % 2) throw new Error('denied') }
          } })
        }))
      const sizes = await page.evaluate(async () => {
        await document.fonts.ready
        const sizes = []
        for (const selector of ['.code-copy-btn', '.copyright-copy-btn']) {
          const button = document.querySelector(selector)
          const widths = [button.offsetWidth]
          for (const copied of ['false', 'true']) {
            button.click()
            await new Promise(resolve => requestAnimationFrame(resolve))
            if (button.dataset.copied !== copied) throw new Error('复制状态错误')
            widths.push(button.offsetWidth)
          }
          sizes.push({ width: new Set(widths).size, height: button.offsetHeight })
        }
        return { sizes, pill: document.querySelector('.post-pill').offsetHeight }
      })
      for (const button of sizes.sizes) {
        assert.equal(button.width, 1)
        assert.ok(button.height >= 44)
      }
      assert.ok(sizes.pill >= 36)
    })

    test('英文窄屏禁用脚本时，键盘可从首页进入人物卡并通过本站导览浏览作品', async t => {
      const page = await visit(t, '/en/#about', {
        javaScriptEnabled: false, reducedMotion: 'reduce', baseURL: gallery.baseUrl, viewport: { width: 320, height: 700 }
      })
      await page.locator('#about a[data-home-person="henji"]').press('Enter')
      await page.locator('#person-henji:target').waitFor()
      await page.waitForLoadState('load')
      const links = page.locator('[data-site-guide] a[data-guide]')
      assert.equal(await links.count(), 3)
      assert.ok(await links.evaluateAll(items => {
        const width = document.documentElement.clientWidth
        return document.documentElement.scrollWidth <= width && items.every(link => {
          const rect = link.getBoundingClientRect()
          return link.textContent.trim() && rect.left >= 0 && rect.right <= width + 1 && rect.height >= 44
        })
      }), '导览应有可读文字与足够的触控区域，且不溢出窄屏')
      const tools = page.locator('[data-about-projects] [data-about-project] [data-preview-title]')
      assert.equal(await tools.count(), 3)
      assert.ok(await tools.evaluateAll(items => items.every(item => {
        const text = document.createRange()
        text.selectNodeContents(item)
        return text.getBoundingClientRect().height <= parseFloat(getComputedStyle(item).lineHeight) + 1
      })), '工具名在窄屏上应完整显示在一行')
      const photo = page.locator('[data-site-guide] a[data-guide="photo"]')
      await photo.focus()
      assert.ok(await photo.evaluate(link => link === document.activeElement))
      assert.ok(await photo.locator('img[src="/bg/night.webp"]').evaluate(img => img.complete && img.naturalWidth > 0))
      await page.keyboard.press('Enter')
      await page.waitForURL('**/en/gallery/')
      await page.locator('[data-photo-id="city"]').waitFor()
    })

    test('关于页导览在首图失效时保留作品集链接，装饰背景跟随主题', async t => {
      const page = await visit(t, '/about/', {
        baseURL: gallery.baseUrl, colorScheme: 'light', reducedMotion: 'reduce'
      }, async page => {
        await page.route('**/bg/night.webp', route => route.abort())
      })
      const photo = page.locator('[data-site-guide] [data-guide="photo"]')
      const frame = photo.locator('[data-image-error]')
      await frame.waitFor()
      assert.equal(await photo.getAttribute('href'), '/gallery/')
      assert.match(await frame.evaluate(el => getComputedStyle(el).backgroundImage), /day\.webp/)
      await page.unroute('**/bg/night.webp')
      await page.locator('#theme-toggle').click()
      await page.locator('html.dark').waitFor()
      assert.match(await frame.evaluate(el => getComputedStyle(el).backgroundImage), /night\.webp/)
    })

    test('关于页人物定位保留目标提示，切换减少动效后仍可直接识别', async t => {
      const page = await visit(t, '/about/', { viewport: { width: 1280, height: 800 } })
      const chosen = page.locator('.about-person-card:target')
      for (const [index, reducedMotion] of [[1, 'no-preference'], [0, 'reduce']]) {
        await page.emulateMedia({ reducedMotion })
        await page.locator('[data-about-person]').nth(index).click()
        await chosen.waitFor()
        const result = await chosen.evaluate(async el => {
          const animations = el.getAnimations()
          await Promise.allSettled(animations.map(a => a.finished))
          return {
            highlighted: getComputedStyle(el).borderColor !== getComputedStyle(document.querySelector('.about-person-card:not(:target)')).borderColor,
            running: animations.length
          }
        })
        assert.ok(result.highlighted)
        if (reducedMotion === 'reduce') assert.equal(result.running, 0)
      }
    })

    test('文章目录、进度、复制失败重试与回顶在减少动效下可用', async t => {
      const page = await visit(t, '/posts/meowstarmap-3-0/', {
        reducedMotion: 'reduce', viewport: { width: 1440, height: 900 }
      }, page => page.addInitScript(() => {
        let allowed = false
        Object.defineProperty(navigator, 'clipboard', { value: {
          writeText: async () => {
            if (!allowed) { allowed = true; throw new Error('denied') }
          }
        } })
      }))
      const chapter = page.locator('[data-toc] a').nth(2)
      await chapter.click()
      await page.waitForFunction(() => document.querySelector('[data-toc] a[aria-current]')?.hash === location.hash)
      const progress = await page.locator('[data-reading-progress] > span').evaluate(el => el.getBoundingClientRect().width)
      assert.ok(progress > 0 && progress < 1440)
      const copy = page.locator('[data-copy-link]')
      const width = await copy.evaluate(el => el.offsetWidth)
      await copy.click()
      await page.getByRole('button', { name: '复制失败' }).waitFor()
      await copy.click()
      await page.getByRole('button', { name: '已复制链接' }).waitFor()
      assert.equal(await copy.evaluate(el => el.offsetWidth), width)
      await page.locator('[data-back-to-top]').focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => scrollY === 0 && document.querySelector('[data-back-to-top]')?.dataset.visible === 'false')
      assert.ok(await page.locator('main h1').evaluate(el => document.activeElement === el), '回顶后焦点应落到文章标题')
      await page.keyboard.press('Tab')
      assert.equal(await page.evaluate(() => !!document.activeElement.closest('footer')), false, '下一次 Tab 不应跳到页脚')
    })

    test('列表进出详情时配对同一作品，回退清理状态，锚点保留原生定位', async t => {
      const page = await visit(t, '/tools/', { viewport: { width: 1440, height: 900 } },
        page => page.addInitScript(() => {
          window.paired = null
          window.addEventListener('pagereveal', event => {
            if (!event.viewTransition) return
            event.viewTransition.ready.then(() => {
              const target = document.querySelector('[data-paired]')
              window.paired = target ? Array.from(document.querySelectorAll('.site-header, .nav-marker, [data-paired] [data-preview-title], [data-paired] [data-preview-cover]'),
                el => getComputedStyle(el).viewTransitionName).sort() : []
            }).catch(() => { window.paired = [] })
          })
        }))
      const details = page.locator('a.primary-link').first()
      const href = await details.getAttribute('href')
      const checkPair = async () => {
        if (engine === chromium) {
          await page.waitForFunction(() => window.paired !== null)
          assert.deepEqual(await page.evaluate(() => window.paired), ['item-cover', 'item-title', 'nav-marker', 'site-header'])
        }
        await page.locator('[data-paired]').waitFor({ state: 'detached' })
        if (engine === chromium) assert.equal(await page.locator('.site-header').evaluate(el => getComputedStyle(el).viewTransitionName), 'none')
      }
      await details.click()
      await page.waitForURL('**' + href)
      await checkPair()
      await page.goBack()
      await details.waitFor()
      await checkPair()
      await page.locator('a[href$="#changelog"]').first().click()
      await page.waitForURL('**' + href + '#changelog')
      await page.waitForFunction(() => {
        const y = document.querySelector('#changelog').getBoundingClientRect().top
        return y >= 70 && y <= 120
      })
      await page.locator('aside [data-tool-nav] a[href="#links"]').click()
      await page.waitForFunction(() => document.querySelectorAll('[data-tool-nav] a[href="#links"][aria-current]').length === 2)
      await page.locator('aside [data-tool-nav] a[href="#features"]').click()
      await page.waitForFunction(() => document.querySelectorAll('[data-tool-nav] a[href="#features"][aria-current]').length === 2)
    })

    test('文章转场按文字实际宽度取景，窄屏长标题仍可完整换行', async t => {
      const page = await visit(t, '/posts/', { viewport: { width: 1440, height: 900 } })
      const card = page.locator('[data-preview-path="/posts/nikki-graphics-settings/"]')
      const measure = title => title.evaluate(async el => {
        await document.fonts.ready
        const range = document.createRange()
        range.selectNodeContents(el.querySelector('a') ?? el)
        const glyphs = range.getBoundingClientRect()
        const box = el.getBoundingClientRect()
        return {
          padding: Math.abs(box.width - glyphs.width),
          lines: Math.round(box.height / parseFloat(getComputedStyle(el).lineHeight)),
          visible: glyphs.left >= 0 && glyphs.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1
        }
      })
      const start = await measure(card.locator('[data-preview-title]'))
      assert.equal(start.lines, 1)
      assert.ok(start.padding < 2, '列表标题的快照不应包含整行留白')
      await card.click()
      await page.waitForURL('**/posts/nikki-graphics-settings/')
      await page.locator('[data-paired]').waitFor({ state: 'detached' })
      const title = page.locator('h1[data-preview-title]')
      const end = await measure(title)
      assert.equal(end.lines, 1)
      assert.ok(end.padding < 2, '详情标题的快照不应包含整行留白')
      await page.setViewportSize({ width: 320, height: 680 })
      const narrow = await measure(title)
      assert.ok(narrow.lines > 1 && narrow.visible)
    })

    if (engine === chromium) test('相关文章跳转与回退只衔接选中的文章标题', async t => {
      const page = await visit(t, '/posts/nikki-pc-troubleshooting/', {}, page => page.addInitScript(() => {
        window.addEventListener('pagereveal', event => {
          if (!event.viewTransition) return
          window.sharedTitles = null
          event.viewTransition.ready.then(() => {
            window.sharedTitles = Array.from(document.querySelectorAll('main h1, main a span'))
              .filter(el => getComputedStyle(el).viewTransitionName === 'item-title')
              .map(el => el.innerText.trim())
          }, () => { window.sharedTitles = [] })
        })
      }))
      const link = page.locator('[data-related-posts] a').first()
      const href = await link.getAttribute('href')
      const title = await link.locator('span span').first().innerText()
      const verify = async () => {
        await page.waitForFunction(() => Array.isArray(window.sharedTitles))
        assert.deepEqual(await page.evaluate(() => window.sharedTitles), [title])
        await page.locator('[data-paired]').waitFor({ state: 'detached' })
      }
      await link.click()
      await page.waitForURL('**' + href)
      await verify()
      await page.goBack()
      await link.waitFor()
      await verify()
    })

    test('窄屏搜索和留言在请求失败后可以原地重试', async t => {
      const page = await visit(t, '/en/guestbook/', { viewport: { width: 320, height: 660 } }, async page => {
        const fail = route => route.fulfill({ status: 503 })
        await page.route('**/api/site/comments?*', fail, { times: 1 })
        await page.route('**/search-index.json', fail, { times: 1 })
      })
      const comments = page.locator('[data-comment-list]')
      const reload = comments.getByRole('button', { name: 'Reload comments' })
      await reload.click()
      await reload.waitFor({ state: 'hidden' })
      assert.equal(await comments.getAttribute('aria-busy'), 'false')
      await page.locator('[data-search-open]').click()
      const input = page.getByRole('combobox')
      await input.fill('flashgaze')
      const panel = await page.locator('.search-panel').boundingBox()
      assert.ok(panel.x >= 7 && panel.x + panel.width <= 313, '两侧保留可点击的遮罩')
      await page.getByRole('button', { name: 'Retry' }).click()
      await page.getByRole('option').first().waitFor()
      assert.equal(await input.inputValue(), 'flashgaze')
      assert.ok(await input.evaluate(el => el === document.activeElement))
      await page.mouse.click(2, 100)
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
    })

    test('图库全部缩略图损坏时仍提供阅读入口', async t => {
      const page = await visit(t, '/gallery/', { baseURL: gallery.baseUrl },
        page => page.route('**/*.webp', route => route.fulfill({ status: 503 })))
      await page.getByText('照片暂时无法加载，请稍后再试。').waitFor()
      assert.equal(await page.locator('[data-photo-id]').count(), 0)
      assert.ok(await page.locator('main a[href="/posts/photography-journey/"]').isVisible())
    })

    if (engine === chromium) test('触屏短拖、纵向滑动不翻页，左右滑动顺序正确', async t => {
      const page = await visit(t, '/gallery/#photo=city', {
        baseURL: gallery.baseUrl, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true
      })
      const frame = page.locator('.viewer-image')
      await frame.waitFor()
      await frame.evaluate(el => Promise.allSettled(el.parentElement.getAnimations().map(a => a.finished)))
      const cdp = await page.context().newCDPSession(page)
      const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
        type, touchPoints: x == null ? [] : [{ x, y }]
      })
      const { x, y, width, height } = await frame.boundingBox()
      const cx = x + width / 2, cy = y + height / 2
      for (const [dx, dy, id] of [[20, 0, 'city'], [10, 80, 'city'], [-100, 4, 'afternoon'], [90, 0, 'city']]) {
        await touch('touchStart', cx, cy)
        for (let step = 1; step <= 5; step++) await touch('touchMove', cx + dx * step / 5, cy + dy * step / 5)
        await touch('touchEnd')
        await page.waitForURL('**/#photo=' + id)
        await page.waitForFunction(() => {
          const slides = document.querySelectorAll('.viewer-slide')
          return slides.length === 1 && getComputedStyle(slides[0]).transform === 'none'
        })
      }
      await page.getByRole('dialog').getByRole('button', { name: '关闭' }).tap()
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      assert.equal(new URL(page.url()).hash, '')
    })

    test('禁用脚本时首屏、移动导航、图库缩略图和原生折叠可用', async t => {
      const page = await visit(t, '/', {
        javaScriptEnabled: false, baseURL: gallery.baseUrl, viewport: { width: 390, height: 844 }
      })
      assert.ok(await page.locator('h1').isVisible())
      assert.equal(await page.locator('[data-home-photo]').count(), 4)
      await page.locator('.mobile-menu summary').click()
      await page.locator('.mobile-menu a[href="/gallery/"]').click()
      const first = page.locator('[data-photo-id]').first().locator('img')
      await first.waitFor()
      assert.equal(await first.evaluate(el => getComputedStyle(el.closest('[data-slot="photo-fade"]')).opacity), '1')
      await page.goto('/tools/meowstarmap/')
      const entry = page.locator('[data-changelog] details').first()
      await entry.locator('summary').click()
      await entry.locator('.changelog-content').waitFor({ state: 'hidden' })
      await entry.locator('summary').click()
      await entry.locator('.changelog-content').waitFor()
      await entry.locator('[data-source-progress]').waitFor()
    })

    test('窄屏禁用脚本时可切换瞬选灵眸样片，暖暖诊所的三条曲线仍有可读数值', async t => {
      const page = await visit(t, '/en/tools/flashgaze/', {
        javaScriptEnabled: false, viewport: { width: 320, height: 700 }, reducedMotion: 'reduce'
      })
      const crop = page.locator('#avatar-preview img:visible')
      assert.match(await crop.getAttribute('src'), /sample-01\.webp$/)
      await page.locator('input[name="avatar-frame"][value="02"]').press('Space')
      assert.match(await crop.getAttribute('src'), /sample-02\.webp$/)
      assert.ok(await crop.evaluate(img => img.complete && img.naturalWidth > 0))
      await page.goto('/tools/nikki-doctor/')
      const report = page.locator('[data-project-flow="nikki-doctor"]')
      assert.deepEqual(await report.locator('dt').allTextContents(), ['游戏延迟', '丢包率', '帧率'])
      assert.deepEqual(await report.locator('dd strong').allTextContents(), ['36–146 ms', '0–4 %', '58–60 FPS'])
      const curves = report.locator('svg polyline')
      assert.equal(await curves.count(), 3)
      assert.ok(await curves.evaluateAll(items => items.every(curve => {
        const rect = curve.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0 && rect.right <= document.documentElement.clientWidth + 1
      })))
    })

    test('空图库和 404 的装饰只入场一次，正文和操作无需等待，减少动效时保持静止', async t => {
      const page = await visit(t, '/gallery/', {}, page => page.addInitScript(() => {
        window.decorations = []
        document.addEventListener('animationstart', event => {
          if (event.target.closest('main [data-slot="empty-state"] svg, main .text-display')) {
            window.decorations.push({ name: event.animationName, once: getComputedStyle(event.target).animationIterationCount === '1' })
          }
        })
      }))
      for (const [path, reduced] of [['/gallery/', false], ['/en/missing/', false], ['/missing/', true]]) {
        if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' })
        if (path !== '/gallery/') await page.goto(path)
        const result = await page.evaluate(async () => {
          const main = document.querySelector('main')
          const button = main.querySelector('[data-slot="button"]')
          const visible = [main.querySelector('h1'), button].every(el => el.offsetHeight && +getComputedStyle(el).opacity > 0)
          await Promise.allSettled(main.getAnimations({ subtree: true }).map(a => a.finished))
          button.focus()
          return { visible, focused: button === document.activeElement, entries: window.decorations }
        })
        assert.ok(result.visible && result.focused)
        assert.equal(result.entries.length > 0, !reduced, path)
        assert.ok(result.entries.every(e => e.once))
      }
    })

    test('双语明暗主题在常见尺寸下无页面横向溢出和导航重叠', async t => {
      const page = await visit(t, '/en/tools/', {
        viewport: { width: 320, height: 640 }, colorScheme: 'dark', reducedMotion: 'reduce'
      })
      for (const [width, height, path] of [
        [320, 640, '/en/tools/'], [390, 844, '/posts/flashgaze-scoring-cli/'],
        [768, 1024, '/'], [844, 390, '/en/gallery/'], [1024, 768, '/en/about/'],
        [1440, 900, '/links/'], [1920, 1080, '/en/missing/']
      ]) {
        await page.setViewportSize({ width, height })
        const dark = width === 320 || width === 768 || width === 1024
        if (width !== 320) {
          await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' })
          await page.goto(path)
        }
        const state = await page.evaluate(async () => {
          await document.fonts.ready
          const rects = Array.from(document.querySelectorAll('.site-header-bar > a, .site-nav a, .site-header-bar button, .header-language, .mobile-menu summary'),
            el => el.getBoundingClientRect()).filter(rect => rect.width)
          const viewport = document.documentElement.clientWidth
          return {
            overflow: Math.max(0, document.documentElement.scrollWidth - viewport),
            overlap: rects.some((rect, i) => rect.left < 0 || rect.right > viewport + 1 ||
              (i > 0 && rects[i - 1].right > rect.left + 1)),
            heading: document.querySelector('h1')?.textContent.trim(),
            dark: document.documentElement.classList.contains('dark')
          }
        })
        assert.ok(state.heading)
        assert.equal(state.overflow, 0, path + ' @ ' + width)
        assert.equal(state.overlap, false, path + ' @ ' + width)
        assert.equal(state.dark, dark)
      }
    })

    test('切到触屏尺寸会缩短面板和按钮动效，同时保留即时按压反馈', async t => {
      const page = await visit(t, '/posts/', { viewport: { width: 1440, height: 900 } })
      const measure = () => page.evaluate(async () => {
        // WebKit updates existing MediaQueryList objects at the next rendering step.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const trigger = document.querySelector('[data-search-open]')
        const button = parseFloat(getComputedStyle(trigger).transitionDuration)
        trigger.click()
        const panel = document.querySelector('.search-panel')
        const opening = panel.getAnimations().find(a => a.effect.getKeyframes().some(f => f.transform))
        const duration = opening.effect.getTiming().duration
        await opening.finished
        document.querySelector('[data-search-close]').click()
        return { button, duration }
      })
      const desktop = await measure()
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await page.setViewportSize({ width: 390, height: 844 })
      await page.waitForFunction(() => innerWidth === 390 && matchMedia('(max-width: 767px)').matches)
      const phone = await measure()
      assert.ok(phone.button > 0 && phone.button < desktop.button)
      assert.ok(phone.duration > 0 && phone.duration < desktop.duration)
    })

    test('首页可单独暂停背景，微小的滚动回摆不会反复收放导航', async t => {
      const page = await visit(t, '/en/', { viewport: { width: 1440, height: 900 } })
      await page.locator('astro-island:not([ssr]) .hero-content').waitFor()
      if (await page.evaluate(() => !matchMedia('(hover: hover) and (pointer: fine)').matches)) return
      const paused = page.getByRole('button', { name: 'Pause background animation' })
      assert.ok(await paused.isVisible(), '持续漂移的背景应提供暂停控制')
      // locator.click() 在部分引擎会先将底部按钮滚到视口中央，影响正在测量的背景位置。
      const clickHere = async button => {
        const { x, y, width, height } = await button.boundingBox()
        await page.mouse.click(x + width / 2, y + height / 2)
      }
      const scale = () => page.locator('.hero-backdrop').evaluate(el => el.getBoundingClientRect().width / el.offsetWidth)
      await page.evaluate(() => scrollTo({ top: 320, behavior: 'instant' }))
      await page.waitForFunction(() => {
        const bg = document.querySelector('.hero-backdrop')
        return bg.getBoundingClientRect().width > bg.offsetWidth * 1.01
      })
      const start = await scale()
      await clickHere(paused)
      const count = () => page.evaluate(() => [...document.querySelectorAll('.aurora-blob, .float-shape')]
        .flatMap(el => el.getAnimations()).filter(a => a.playState === 'running').length)
      assert.equal(await count(), 0)
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      assert.ok(Math.abs(await scale() - start) < .002, '暂停时应保留当前位置，避免背景跳回原尺寸')
      await page.mouse.move(230, 334)
      assert.equal(await page.locator('.hero-spotlight[data-lit]').count(), 0)
      await clickHere(page.getByRole('button', { name: 'Resume background animation' }))
      assert.ok(await count() > 0)
      await page.waitForFunction(() => {
        const bg = document.querySelector('.hero-backdrop')
        return Math.abs(bg.getBoundingClientRect().width - bg.offsetWidth) < 1
      })
      assert.equal(await page.evaluate(() => scrollY), 0)
      const header = page.locator('.site-header')
      for (const [top, solid] of [[85, true], [78, true], [48, false]]) {
        await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), top)
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        assert.equal(await header.getAttribute('data-scrolled'), String(solid))
      }
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await paused.waitFor({ state: 'hidden' })
      assert.equal(await count(), 0)
    })

    test('图片占位只在接近视口且未被弹窗遮挡时播放', async t => {
      let release
      const delayed = new Promise(resolve => { release = resolve })
      t.after(release)
      const page = await visit(t, '/', { viewport: { width: 1366, height: 768 } }, page =>
        page.route('**/projects/*.webp', async route => {
          await delayed
          await route.continue()
        }), 'domcontentloaded')
      // 第二屏首张封面可能已经进入预加载范围，取下一行验证离屏暂停。
      const frame = page.locator('#tools [data-project="nikki-doctor"] [data-image-frame]')
      const running = () => frame.evaluate(el => el.querySelector('[data-slot="skeleton"]')
        .getAnimations().some(a => a.playState === 'running'))
      await page.locator('astro-island:not([ssr]) .hero-content').waitFor()
      assert.equal(await running(), false, '屏幕外的图片占位保持静止')
      await frame.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
      await page.waitForFunction(() => document.querySelector('#tools [data-project="nikki-doctor"] [data-slot="skeleton"]')
        ?.getAnimations().some(a => a.playState === 'running'))
      await page.keyboard.press('Control+k')
      await page.getByRole('combobox').waitFor()
      assert.equal(await running(), false, '弹窗打开后暂停底层动画')
      release()
      await frame.locator('[data-slot="skeleton"]').waitFor({ state: 'detached' })
    })

    test('支持原生滚动时间线时首屏只移动背景，无需加载 GSAP 分包', async t => {
      const page = await visit(t, '/', { viewport: { width: 1440, height: 900 } })
      const hero = page.locator('astro-island:not([ssr]) [data-hero]')
      const result = await hero.evaluate(async el => {
        if (!matchMedia('(hover: hover) and (pointer: fine)').matches ||
          !CSS.supports('view-timeline-name: --test') ||
          !CSS.supports('animation-range: exit-crossing 0% exit-crossing 100%')) return null
        const content = el.querySelector('.hero-content')
        await document.fonts.ready
        await Promise.allSettled(content.getAnimations({ subtree: true }).map(a => a.finished))
        const before = content.getBoundingClientRect().top
        scrollTo({ top: innerHeight / 2, behavior: 'instant' })
        for (let i = 0; i < 5; i++) await new Promise(resolve => requestAnimationFrame(resolve))
        return {
          movement: content.getBoundingClientRect().top + scrollY - before,
          scale: el.firstElementChild.getBoundingClientRect().width / el.clientWidth,
          extras: performance.getEntriesByType('resource').filter(r => /\/(gsap|ScrollTrigger)\./i.test(r.name)).length,
        }
      })
      if (!result) return
      assert.equal(result.extras, 0, '支持原生联动时不请求兼容包')
      assert.ok(Math.abs(result.movement) < 1, '文字只随文档滚动')
      assert.ok(result.scale > 1 && result.scale < 1.06, '背景有少量缩放')
    })

    if (engine === chromium) test('首页延迟绘制远端内容时仍能精确定位到末尾区块', async t => {
      const page = await visit(t, '/', { viewport: { width: 390, height: 844 }, baseURL: gallery.baseUrl })
      await page.locator('astro-island:not([ssr]) .hero-content').waitFor()
      const title = page.locator('#about h2').first()
      const skipped = await title.evaluate(async el => {
        await document.fonts.ready
        return !el.checkVisibility({ contentVisibilityAuto: true })
      })
      assert.ok(skipped, '未进入视口的远处内容应暂缓绘制')
      await page.evaluate(() => { location.hash = 'about' })
      await page.waitForFunction(() => Math.abs(document.querySelector('#about').getBoundingClientRect().top -
        parseFloat(getComputedStyle(document.querySelector('#about')).scrollMarginTop)) < 2)
      const top = await title.evaluate(el => el.getBoundingClientRect().top)
      assert.ok(top > 70 && top < 320)
      await page.locator('#about a[href="/about/"]').first().click()
      await page.waitForURL('**/about/')
      await page.goBack()
      await page.waitForFunction(y => Math.abs(document.querySelector('#about h2').getBoundingClientRect().top - y) < 3, top)
    })

    test('通过首页锚点跳转时不叠加沿途卡片的入场动画', async t => {
      const page = await visit(t, '/', { viewport: { width: 1280, height: 720 } })
      await page.locator('astro-island:not([ssr]) .hero-content').waitFor()
      const arrivals = await page.evaluate(async () => {
        const destination = document.querySelector('#latest-posts')
        const frames = new Set()
        const cards = [...document.querySelectorAll('[data-reveal], [data-preview-path]')]
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
        await frame()
        document.querySelector('.hero-btn-ghost').click()
        for (let i = 0; i < 160; i++) {
          await frame()
          for (const card of cards) {
            if (card.getAnimations().some(a => a.effect.getKeyframes().some(f => f.opacity < 1))) frames.add(card)
          }
          if (destination.getBoundingClientRect().top < 100) break
        }
        return { count: frames.size, top: destination.getBoundingClientRect().top }
      })
      assert.ok(arrivals.top < 100)
      assert.equal(arrivals.count, 0)
    })

    test('滚动入场保留可见正文，首次播放后不重播，离屏光斑暂停', async t => {
      const page = await visit(t, '/', { viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' })
      const title = page.locator('#latest-title')
      await page.locator('astro-island:not([ssr]) .hero-content').evaluate(async el => {
        await Promise.allSettled([document.fonts.ready, ...el.getAnimations({ subtree: true }).map(a => a.finished)])
      })
      const fine = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)
      if (fine) {
        // locator.hover() 会要求浏览器先滚动目标，滚动本身会关闭光斑。
        await page.mouse.move(410, 310, { steps: 12 })
        assert.equal(await page.evaluate(() => scrollY), 0)
        await page.locator('.hero-spotlight[data-lit]').waitFor({ state: 'attached' })
      }
      // 在浏览器内采样，避免跨进程读取刚好错过短动画。
      const enter = () => title.evaluate(async el => {
        const top = el.getBoundingClientRect().top + scrollY - innerHeight + 40
        const frames = []
        scrollTo({ top, behavior: 'instant' })
        for (let i = 0; i < 10; i++) {
          await new Promise(resolve => requestAnimationFrame(resolve))
          frames.push(Number(getComputedStyle(el).opacity))
        }
        return frames
      })
      const frames = await enter()
      assert.ok(frames.every(opacity => opacity > 0))
      assert.ok(frames.some(opacity => opacity < 1))
      await title.evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
      await page.locator('[data-hero][data-paused]').waitFor({ state: 'attached' })
      assert.equal(await page.locator('.hero-spotlight[data-lit]').count(), 0)
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      await page.locator('[data-hero]:not([data-paused])').waitFor({ state: 'attached' })
      await title.evaluate(el => Promise.allSettled(el.getAnimations().map(a => a.finished)))
      assert.ok((await enter()).every(opacity => opacity === 1))
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.locator('.hero-spotlight').waitFor({ state: 'detached' })
      assert.equal(await page.locator('.aurora-blob').first().evaluate(el => el.getAnimations().length), 0)
    })
  })
}
