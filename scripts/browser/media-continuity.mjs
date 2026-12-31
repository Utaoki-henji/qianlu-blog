import assert from 'node:assert/strict'
import { test } from 'node:test'

const phone = { width: 390, height: 844 }
const desktop = { width: 1440, height: 900 }

export function mediaContinuityTests(visit, galleryUrl, engine) {
  test('灯箱双源失效后保留同一张缩略图，翻页、退出和焦点恢复仍可用', async t => {
    const page = await visit(t, '/gallery/', { baseURL: galleryUrl(), viewport: desktop })
    const opener = page.locator('astro-island:not([ssr]) [data-photo-id="city"] button')
    await opener.locator('img').evaluate(img => img.decode())
    await opener.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    const frame = dialog.locator('.viewer-image')
    await frame.locator('img[data-ready=true]').first().waitFor()
    // 网格和 2K 预览共用 URL，浏览器可能直接复用内存中的像素。仅使弹窗的两路图源失效。
    await frame.locator('img').evaluateAll(images => {
      for (const img of images) img.dispatchEvent(new Event('error'))
    })
    const retained = frame.locator('[data-slide-id="city"][aria-hidden=false]')
    await retained.getByRole('status').waitFor()
    assert.equal(await frame.getAttribute('aria-busy'), 'false')
    assert.match(await retained.getByRole('status').innerText(), /已保留预览/)
    assert.ok(await retained.locator('canvas').evaluate(el => el.width > 0 && el.offsetWidth > 0))
    assert.match(await dialog.getAttribute('aria-label'), /city/)
    await page.keyboard.press('ArrowRight')
    await page.waitForURL('**/#photo=afternoon')
    await frame.locator('[data-slide-id="afternoon"][aria-hidden=false]').waitFor()
    await frame.locator('canvas').waitFor({ state: 'detached' })
    assert.equal(await dialog.getByRole('status').count(), 0)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.ok(await opener.evaluate(button => document.activeElement === button))
  })

  test('灯箱直达的图源全部损坏时只显示错误信息，换片后恢复', async t => {
    const page = await visit(t, '/en/gallery/#photo=city', { baseURL: galleryUrl(), viewport: phone },
      p => p.route(/\/bg\/night\.webp(\?|$)/, route => route.abort()))
    const frame = page.locator('.viewer-image[aria-busy=false]')
    await frame.getByRole('status').waitFor()
    assert.match(await frame.getByRole('status').innerText(), /could not be loaded/)
    assert.equal(await frame.getByRole('img').count(), 0)
    await page.keyboard.press('ArrowRight')
    await frame.locator('[data-slide-id="afternoon"][aria-hidden=false] img[data-ready=true]').first().waitFor()
    assert.equal(await frame.getByRole('status').count(), 0)
  })

  test('图库同帧失效只重排一次，分类消失后将键盘焦点交给有效选项', async t => {
    const page = await visit(t, '/gallery/', { baseURL: galleryUrl(), viewport: desktop })
    const grid = page.locator('astro-island:not([ssr]) [data-gallery-grid]')
    // Astro 移除 ssr 标记后，React 可能还没给缩略图绑定 error 处理器。
    // 等四张卡片都由 React 确认解码，再在同一帧制造故障。
    await grid.locator('[data-slot="photo-fade"][data-ready=true]').nth(3).waitFor()
    await page.evaluate(() => document.fonts.ready)
    const count = await grid.evaluate(async el => {
      const card = id => el.querySelector('[data-photo-id="' + id + '"] button')
      const remaining = card('lights')
      let moves = 0
      const animate = remaining.animate.bind(remaining)
      remaining.animate = (...args) => { moves++; return animate(...args) }
      card('city').focus()
      for (const id of ['city', 'afternoon', 'city']) card(id).querySelector('img').dispatchEvent(new Event('error'))
      for (let i = 0; i < 30 && el.querySelectorAll('button').length > 2; i++) await new Promise(requestAnimationFrame)
      delete remaining.animate
      return { moves, remaining: el.querySelectorAll('button').length }
    })
    assert.deepEqual(count, { moves: 1, remaining: 2 })
    const all = page.locator('[data-category="all"]')
    assert.ok(await all.evaluate(el => el === document.activeElement))
    const other = page.locator('[data-category="other"]')
    await other.focus()
    await page.keyboard.press('Enter')
    await grid.locator('[data-photo-id="last"] img').evaluate(img => img.dispatchEvent(new Event('error')))
    await page.locator('[data-category="all"][aria-pressed=true]:focus').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await grid.locator('[data-photo-id="lights"] button:not([inert])').focus()
    await grid.locator('[data-photo-id="lights"] img').evaluate(img => img.dispatchEvent(new Event('error')))
    await page.locator('.gallery-page h1:focus').waitFor()
    assert.equal(await grid.count(), 0)
  })

  if (engine === 'chromium') test('慢图未解码时反向手势带动当前画面，松手后稳定回到原片', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const page = await visit(t, '/en/gallery/#photo=city', {
      baseURL: galleryUrl(), viewport: phone, isMobile: true, hasTouch: true
    }, p => p.route(/\/bg\/day\.webp(\?|$)/, async route => {
      await gate.promise
      await route.continue()
    }), 'domcontentloaded')
    const frame = page.locator('.viewer-image')
    await page.locator('.viewer-image[aria-busy=false]').waitFor()
    await page.keyboard.press('ArrowRight')
    await page.locator('.viewer-image[aria-busy=true]').waitFor()
    const cdp = await page.context().newCDPSession(page)
    const { x, y, width, height } = await frame.boundingBox()
    const send = (type, fraction) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: fraction == null ? [] : [{ x: x + width * fraction, y: y + height / 2 }]
    })
    await send('touchStart', .26)
    await send('touchMove', .46)
    await send('touchMove', .72)
    const delta = await frame.evaluate(async el => {
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      const current = el.querySelector('[data-slide-id="city"][aria-hidden=false]')
      return current.getBoundingClientRect().left - el.getBoundingClientRect().left
    })
    assert.ok(delta > width * .12 && delta <= width / 3, String(delta))
    await send('touchEnd')
    await page.waitForURL('**/#photo=city', { waitUntil: 'commit' })
    gate.resolve()
    await page.waitForFunction(() => {
      const slides = document.querySelectorAll('.viewer-slide')
      return slides.length === 1 && slides[0].dataset.slideId === 'city' &&
        getComputedStyle(slides[0]).transform === 'none'
    })
    assert.equal(await frame.getAttribute('aria-busy'), 'false')

    // 现在下一张已经解码。向左快滑时，它应从右侧进入，不继承上一张的向左位移。
    await page.locator('[data-photo-id="afternoon"] img').evaluate(img => img.decode())
    await send('touchStart', .8)
    await send('touchMove', .5)
    await send('touchMove', .13)
    const entry = frame.evaluate(async el => {
      const offsets = []
      for (let i = 0; i < 60 && offsets.length < 5; i++) {
        await new Promise(requestAnimationFrame)
        const next = el.querySelector('[data-slide-id="afternoon"][aria-hidden=false]')
        if (next) offsets.push(next.getBoundingClientRect().left - el.getBoundingClientRect().left)
      }
      return offsets
    })
    await send('touchEnd')
    const offsets = await entry
    assert.ok(offsets.length && offsets.every(dx => dx >= -1), JSON.stringify(offsets))
  })
}
