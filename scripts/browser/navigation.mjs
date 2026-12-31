import assert from 'node:assert/strict'
import { test } from 'node:test'

const desktop = { width: 1440, height: 900 }

async function captureRoutes(page) {
  await page.addInitScript(() => {
    window.addEventListener('pageswap', () => { window.arrival = null })
    window.addEventListener('pagereveal', ({ viewTransition }) => {
      if (!viewTransition) return
      viewTransition.ready.then(() => {
        const css = document.documentElement.style
        window.coverCorners = [css.getPropertyValue('--cover-start'), css.getPropertyValue('--cover-end')]
        const pair = document.getAnimations().find(a => a.effect?.pseudoElement === '::view-transition-image-pair(item-title)')
        const hidden = pair?.effect.getKeyframes().filter(frame => frame.opacity === '0') ?? []
        window.titleHiddenAtMidpoint = hidden.length >= 2 && hidden[0].computedOffset < .5 && hidden.at(-1).computedOffset > .5
        const title = document.querySelector('[data-paired] [data-preview-title]')
        window.arrival = {
          mode: document.documentElement.dataset.routeMotion,
          title: title?.innerText.trim() ?? null,
          cover: !!document.querySelector('[data-paired-cover]'),
          intro: document.documentElement.hasAttribute('data-intro')
        }
      }, () => { window.arrival = { mode: 'skipped' } })
    })
  })
}

async function arrival(page) {
  await page.waitForFunction(() => window.arrival)
  await page.locator('[data-route-motion], [data-paired], [data-paired-cover], [data-paired-photo]').first().waitFor({ state: 'detached' })
  return page.evaluate(() => window.arrival)
}

export function navigationTests(visit, engine, galleryUrl) {
  test('模块不可用时侧栏已按屏宽排版，按钮可以展开，禁用脚本时直接显示内容', async t => {
    for (const viewport of [desktop, { width: 390, height: 844 }]) {
      const page = await visit(t, '/#gallery', { baseURL: galleryUrl(), viewport },
        p => p.route('**/*.js', route => route.abort()))
      const toggle = page.locator('.sidebar-toggle')
      assert.ok(await toggle.isVisible())
      assert.equal(await page.locator('#home-sidebar-main').isVisible(), viewport === desktop)
      assert.ok(await page.locator('#home-sidebar-info').isHidden())
      await toggle.evaluate(el => el.click())
      assert.ok(await page.locator('#home-sidebar-main').isVisible())
      assert.ok(await page.locator('#home-sidebar-info').isVisible())
    }
    const page = await visit(t, '/', { javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
    assert.ok(await page.locator('.sidebar-toggle').isHidden())
    assert.ok(await page.locator('#home-sidebar-info').isVisible())
  })

  test('首屏尚未水合时，指针按下立即结束取景框入场', async t => {
    const page = await visit(t, '/', { viewport: desktop }, page =>
      page.route('**/*.js', route => route.abort()))
    const result = await page.locator('.hero-btn-primary').evaluate(button => {
      const root = document.documentElement
      const before = root.hasAttribute('data-intro')
      button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
      return [before, root.hasAttribute('data-intro'), getComputedStyle(document.querySelector('.hero-actions')).animationName]
    })
    assert.deepEqual(result, [true, false, 'none'])
  })

  test('没有主题快照时，连续换色仍同步更新整页和按钮名称', async t => {
    const page = await visit(t, '/tools/', { viewport: desktop, colorScheme: 'light' }, page =>
      page.addInitScript(() => Object.defineProperty(document, 'startViewTransition', { value: undefined })))
    const result = await page.locator('#theme-toggle').evaluate(button => {
      for (let i = 0; i < 3; i++) button.click()
      const transitions = document.getAnimations().filter(animation =>
        animation instanceof CSSTransition && /color|shadow/.test(animation.transitionProperty))
      return [document.documentElement.classList.contains('dark'), button.ariaLabel === button.dataset.labelLight,
        localStorage.getItem('qianlu.theme'), transitions.length]
    })
    assert.deepEqual(result, [true, true, 'dark', 0])
    await page.locator('[data-theme-changing]').waitFor({ state: 'detached' })
  })

  test('导航指示线按距离调整时长，英文平板菜单打开时暂停背景', async t => {
    const page = await visit(t, '/en/', { viewport: desktop })
    await page.locator('astro-island:not([ssr]) [data-hero]').waitFor()
    const [near, far] = await page.locator('.site-nav').evaluate(async nav => {
      await document.fonts.ready
      const marker = nav.querySelector('.nav-marker')
      const links = nav.querySelectorAll('a')
      const travel = async link => {
        link.focus()
        const ms = parseFloat(getComputedStyle(marker).transitionDuration)
        await Promise.allSettled(marker.getAnimations().map(a => a.finished))
        return ms
      }
      return [await travel(links[1]), await travel(links[links.length - 1])]
    })
    assert.ok(near > 0 && far > near, [near, far].join(' / '))
    await page.setViewportSize({ width: 900, height: 900 })
    await page.locator('.mobile-menu summary').click()
    await page.locator('[data-hero][data-paused]').waitFor({ state: 'attached' })
    await page.keyboard.press('Escape')
    await page.locator('[data-hero]:not([data-paused])').waitFor({ state: 'attached' })
  })

  test('键盘与点击从搜索结果进入文章，回退不误配原列表的同名标题', async t => {
    const page = await visit(t, '/posts/', { viewport: desktop }, captureRoutes)
    for (const keyboard of [true, false]) {
      await page.locator('[data-search-open]').click()
      const input = page.getByRole('combobox')
      await input.fill('着色器缓存')
      const link = page.locator('#search-results [data-preview-link]').first()
      const href = await link.getAttribute('href')
      await link.evaluate(async el => {
        await Promise.allSettled(el.closest('dialog').getAnimations({ subtree: true })
          .filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished))
        window.addEventListener('pageswap', () => {
          sessionStorage.setItem('search-source', String(document.querySelector('[data-paired]') === el))
        }, { once: true })
      })
      // WebKit 在展开列表的首帧可能尚未布局标题，先等面板落稳再取值。
      const heading = link.locator('[data-preview-title]')
      await heading.waitFor({ state: 'visible' })
      const title = (await heading.textContent()).trim()
      assert.ok(title)
      if (keyboard) await input.press('Enter')
      else await link.click()
      await page.waitForURL('**' + href)
      assert.equal(await page.locator('main h1').innerText(), title)
      if (engine === 'chromium') {
        assert.equal(await page.evaluate(() => sessionStorage.getItem('search-source')), 'true')
        assert.deepEqual(await arrival(page), { mode: 'detail', title, cover: false, intro: false })
      }
      await page.goBack()
      await page.waitForURL('**/posts/')
      if (engine === 'chromium') assert.equal((await arrival(page)).title, null)
      assert.equal(await page.locator('dialog[open]').count(), 0)
    }
  })

  if (engine !== 'chromium') return

  test('仅支持跨页快照时整页淡化，返回后立即前往更新日志不叠加转场', async t => {
    const page = await visit(t, '/tools/', { viewport: desktop }, p => p.addInitScript(() => {
      Object.defineProperty(window, 'navigation', { value: undefined })
      window.addEventListener('pagereveal', ({ viewTransition }) => {
        if (!viewTransition) { window.fallbackMotion = 'native'; return }
        viewTransition.ready.then(() => {
          window.fallbackMotion = document.documentElement.dataset.routeMotion
        }, () => { window.fallbackMotion = 'native' })
      })
    }))
    const card = page.locator('[data-preview-path="/tools/meowstarmap/"]')
    await card.locator('a.primary-link').click()
    await page.waitForURL('**/tools/meowstarmap/')
    await page.waitForFunction(() => window.fallbackMotion === 'fade')
    assert.equal(await page.locator('[data-intro], [data-paired]').count(), 0)
    await page.goBack()
    await page.waitForFunction(() => window.fallbackMotion === 'fade')
    await card.locator('a[href$="#changelog"]').click()
    await page.waitForURL('**/tools/meowstarmap/#changelog')
    await page.waitForFunction(() => {
      const top = document.querySelector('#changelog').getBoundingClientRect().top
      return window.fallbackMotion === 'native' && top >= 70 && top <= 120
    })
  })

  test('首页锚点进入项目后按原卡片返回，保留入口地址和滚动位置', async t => {
    const page = await visit(t, '/', { viewport: desktop }, captureRoutes)
    await page.locator('.hero-btn-primary').click()
    await page.waitForFunction(() => {
      const target = document.querySelector('#tools:target')
      return target && Math.abs(target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop)) < 2
    })
    const card = page.locator('[data-project="flashgaze"]')
    await card.locator('img').evaluate(img => img.decode())
    const title = await card.locator('[data-preview-title]').innerText()
    const sourceRadius = await card.locator('[data-preview-cover]').evaluate(el => getComputedStyle(el).borderRadius)
    const top = await page.evaluate(() => scrollY)
    await card.locator('a.primary-link').click()
    await page.waitForURL('**/tools/flashgaze/')
    assert.deepEqual(await arrival(page), { mode: 'detail', title, cover: true, intro: false })
    const destinationRadius = await page.locator('[data-detail] [data-preview-cover]').evaluate(el => getComputedStyle(el).borderRadius)
    assert.notEqual(sourceRadius, destinationRadius)
    assert.deepEqual(await page.evaluate(() => window.coverCorners), [sourceRadius, destinationRadius])
    assert.ok(await page.evaluate(() => window.titleHiddenAtMidpoint), '图文换边时，标题不能从封面上扫过')
    await page.goBack()
    await page.waitForURL('**/#tools')
    assert.deepEqual(await arrival(page), { mode: 'return', title, cover: true, intro: false })
    assert.deepEqual(await page.evaluate(() => window.coverCorners), [destinationRadius, sourceRadius])
    assert.ok(await page.evaluate(() => window.titleHiddenAtMidpoint))
    assert.ok(await page.evaluate(() => !document.documentElement.style.getPropertyValue('--cover-start')))
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - top) < 2)
  })

  test('首页与灯箱各有锚点时，进出仍衔接同一张照片', async t => {
    const page = await visit(t, '/#gallery', { baseURL: galleryUrl(), viewport: desktop }, captureRoutes)
    const photo = page.locator('[data-home-photo][href$="=city"]')
    await photo.scrollIntoViewIfNeeded()
    await photo.locator('img').evaluate(img => img.decode())
    await photo.click()
    await page.waitForURL('**/gallery/#photo=city')
    assert.equal((await arrival(page)).mode, 'photo')
    await page.locator('.viewer-image[aria-busy=false]').waitFor()
    await page.goBack()
    await page.waitForURL('**/#gallery')
    assert.equal((await arrival(page)).mode, 'photo')
    assert.ok(await photo.isVisible())
  })

  test('目标封面一直未就绪时按时结束快照，迟到的解码只更新原图', async t => {
    const page = await visit(t, '/tools/', { viewport: desktop }, captureRoutes)
    const card = page.locator('[data-preview-path="/tools/flashgaze/"]')
    await card.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await card.locator('img').evaluate(img => img.decode())
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    await page.route('**/projects/flashgaze-cover.webp', async route => {
      await gate.promise
      await route.continue()
    })
    await card.locator('a.primary-link').click({ noWaitAfter: true })
    await page.waitForURL('**/tools/flashgaze/', { waitUntil: 'domcontentloaded' })
    assert.equal((await arrival(page)).cover, true)
    const image = page.locator('[data-detail] [data-preview-cover] img')
    assert.ok(await image.evaluate(img => !img.complete))
    gate.resolve()
    await image.evaluate(img => img.decode())
    await page.locator('[data-detail] [data-preview-cover].is-loading').waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--cover-wait')), '')
  })

  test('栏目切换与语言切换各播放一次，侧栏链接保持独立', async t => {
    const page = await visit(t, '/posts/', { viewport: desktop }, captureRoutes)
    await page.locator('.site-nav a[href="/tools/"]').click()
    await page.waitForURL('**/tools/')
    assert.deepEqual(await arrival(page), { mode: 'section', title: null, cover: false, intro: false })
    await page.locator('.header-language').click()
    await page.waitForURL('**/en/tools/')
    assert.deepEqual(await arrival(page), { mode: 'fade', title: null, cover: false, intro: false })
    assert.equal(await page.locator('.site-nav [aria-current]').getAttribute('href'), '/en/tools/')
  })

  test('工具封面损坏时仅衔接当前语言的主名，后退和前进都能重新定位入口', async t => {
    const page = await visit(t, '/en/tools/', { viewport: desktop }, async page => {
      await captureRoutes(page)
      await page.route('**/projects/flashgaze-cover.webp', route => route.abort())
    })
    const card = page.locator('[data-preview-path="/en/tools/flashgaze/"]')
    await card.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await card.locator('[data-image-error]').waitFor({ state: 'attached' })
    const expected = { title: 'FlashGaze', cover: false, intro: false }
    await card.locator('a.primary-link').click()
    await page.waitForURL('**/en/tools/flashgaze/')
    assert.deepEqual(await arrival(page), { ...expected, mode: 'detail' })
    assert.equal(await page.evaluate(() => window.titleHiddenAtMidpoint), false)
    await page.goBack()
    assert.deepEqual(await arrival(page), { ...expected, mode: 'return' })
    await page.goForward()
    assert.deepEqual(await arrival(page), { ...expected, mode: 'detail' })
  })
}
