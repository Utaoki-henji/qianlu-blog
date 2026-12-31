import assert from 'node:assert/strict'
import { test } from 'node:test'

const phone = { width: 390, height: 844 }
const desktop = { width: 1440, height: 900 }

export function continuityTests(visit, galleryUrl, engine) {
  test('灯箱开合中旋转视口或开启减少动效，缩略图、焦点和滚动锁完整恢复', async t => {
    const page = await visit(t, '/gallery/', { baseURL: galleryUrl(), viewport: phone })
    const button = page.locator('astro-island:not([ssr]) [data-photo-id="city"] button')
    await button.locator('img').evaluate(img => img.decode())
    const started = await button.evaluate(async el => {
      el.focus()
      el.click()
      await new Promise(requestAnimationFrame)
      const frame = document.querySelector('.photo-viewer[data-moving] .viewer-image')
      frame?.getAnimations().forEach(a => a.pause())
      return !!frame && !!el.querySelector('[data-photo-source]')
    })
    assert.ok(started)
    await page.setViewportSize({ width: 844, height: 390 })
    await page.locator('[data-moving], [data-photo-source]').first().waitFor({ state: 'detached' })
    const close = page.locator('dialog[open] .viewer-close')
    assert.ok(await close.isVisible())
    await close.evaluate(el => el.click())
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('dialog[open]').waitFor({ state: 'detached' })
    assert.ok(await button.evaluate(el => document.activeElement === el &&
      !document.querySelector('[data-photo-source], [data-moving], [data-closing]') &&
      getComputedStyle(el.querySelector('img')).visibility === 'visible' &&
      getComputedStyle(document.documentElement).overflowY !== 'hidden'))
  })

  test('导航在断点处关闭手机菜单，工具目录指示线始终跟随真实章节', async t => {
    const page = await visit(t, '/tools/flashgaze/', { viewport: phone })
    const menu = page.locator('.mobile-menu')
    await menu.locator('summary').click()
    await page.setViewportSize({ width: 768, height: 900 })
    await page.waitForFunction(() => !document.querySelector('.mobile-menu').open)
    assert.equal(await menu.locator('nav').getAttribute('inert'), null)
    const target = page.locator('[data-tool-pills] a[href="#features"]')
    await target.click()
    await target.locator('.tool-section-marker').waitFor({ state: 'attached' })
    assert.equal(await target.getAttribute('aria-current'), 'location')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize(desktop)
    const rail = page.locator('aside [data-tool-nav] a[aria-current]')
    await rail.waitFor()
    const active = await rail.getAttribute('href')
    assert.equal(await page.locator('.tool-section-marker').evaluate(el => el.parentElement.getAttribute('href')), active)
    assert.equal(await page.locator('.tool-section-marker').count(), 1)
  })

  test('筛选和翻页中启用减少动效，首帧立即显示最终画面', async t => {
    const page = await visit(t, '/en/gallery/', { baseURL: galleryUrl(), viewport: desktop })
    await page.locator('astro-island:not([ssr]) [data-gallery-grid]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const reduce = async () => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      return page.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        const selector = document.querySelector('dialog[open]') ? '.viewer-slide' : '[data-gallery-grid] [data-photo-id]'
        return [...document.querySelectorAll(selector)].map(el => ({
          visible: el.ariaHidden !== 'true' && !el.querySelector('button[inert]'),
          opacity: Number(getComputedStyle(el).opacity),
          transform: getComputedStyle(el).transform
        }))
      })
    }
    await page.locator('[data-category="night"]').evaluate(async el => {
      el.click()
      await new Promise(requestAnimationFrame)
    })
    const filtered = await reduce()
    await page.locator('[data-photo-id="city"] button').click()
    await page.locator('.viewer-image[aria-busy="false"]').waitFor()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => document.querySelector('.viewer-image[aria-busy="false"]') &&
      document.querySelector('.viewer-title')?.textContent.includes('lights'))
    const slides = await reduce()
    assert.equal(filtered.filter(card => card.visible).length, 2)
    assert.equal(slides.filter(slide => slide.visible).length, 1)
    for (const frame of [...filtered, ...slides]) {
      assert.equal(frame.transform, 'none')
      assert.equal(frame.opacity, Number(frame.visible), JSON.stringify({ filtered, slides }))
    }
  })

  test('弱网下减少动效只暴露已解码照片，后到的新图直接接替', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const page = await visit(t, '/gallery/#photo=city', { baseURL: galleryUrl(), viewport: phone },
      p => p.route(/\/bg\/day\.webp(\?|$)/, async route => {
        await gate.promise
        await route.continue()
      }), 'domcontentloaded')
    await page.locator('.viewer-image[aria-busy="false"]').waitFor()
    await page.keyboard.press('ArrowRight')
    await page.locator('.viewer-image[aria-busy="true"]').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const exposed = () => page.locator('.viewer-slide[aria-hidden=false]').evaluateAll(items =>
      items.map(el => [el.querySelector('img[data-ready=true]')?.getAttribute('src'), getComputedStyle(el).opacity]))
    const waiting = await exposed()
    gate.resolve()
    await page.locator('.viewer-image[aria-busy="false"]').waitFor()
    const ready = await exposed()
    for (const [frame, name] of [[waiting, 'night'], [ready, 'day']]) {
      assert.equal(frame.length, 1)
      assert.ok(frame[0][0]?.includes('/bg/' + name + '.webp') && frame[0][1] === '1', JSON.stringify(frame))
    }
  })

  test('首张照片仍在使用缩略图时翻页，画面、标题和拍摄参数一起交接', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const hold = async route => {
      await gate.promise
      await route.continue()
    }
    const page = await visit(t, '/gallery/', { baseURL: galleryUrl(), viewport: phone },
      p => p.route(/\/bg\/day\.webp(\?|$)/, hold), 'domcontentloaded')
    const opener = page.locator('astro-island:not([ssr]) [data-photo-id="city"] button')
    await opener.locator('img').evaluate(img => img.decode())
    await page.route(/\/bg\/night\.webp(\?|$)/, hold)
    await opener.click()
    const dialog = page.getByRole('dialog')
    await dialog.locator('[aria-controls="photo-details"]').click()
    await page.keyboard.press('ArrowRight')
    await page.waitForURL('**/#photo=afternoon', { waitUntil: 'commit' })
    const pending = await dialog.evaluate(el => ({
      title: el.querySelector('.viewer-title').textContent,
      label: el.getAttribute('aria-label'),
      caption: el.querySelector('.viewer-slide[aria-hidden=false] [role="img"]')?.getAttribute('aria-label'),
      camera: el.querySelector('#photo-details:not([inert])')?.textContent.includes('Camera'),
      preview: [...el.querySelectorAll('canvas, img[data-ready=true]')].some(layer =>
        (layer.naturalWidth ?? layer.width) > 0 && layer.offsetWidth > 0)
    }))
    gate.resolve()
    assert.equal(pending.preview, true)
    assert.match(pending.title, /city/)
    assert.match(pending.label, /city/)
    assert.match(pending.caption, /city/)
    assert.equal(pending.camera, true)
    await dialog.locator('.viewer-image[aria-busy=false]').waitFor()
    assert.match(await dialog.getAttribute('aria-label'), /afternoon/)
    await dialog.locator('canvas').waitFor({ state: 'detached' })
    assert.equal(await dialog.locator('#photo-details').count(), 0)
  })

  test('慢网换图时标题和参数随画面交接，经过无参数照片后信息面板保持收起', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const page = await visit(t, '/en/gallery/#photo=city', { baseURL: galleryUrl(), viewport: phone }, p =>
      p.route(/\/bg\/day\.webp(\?|$)/, async route => {
        await gate.promise
        await route.continue()
      }), 'domcontentloaded')
    const dialog = page.getByRole('dialog')
    const details = dialog.getByRole('button', { name: 'Photo details' })
    await dialog.locator('.viewer-image[aria-busy=false]').waitFor()
    await details.focus()
    await page.keyboard.press('Enter')
    await dialog.getByRole('region').waitFor()
    await page.keyboard.press('ArrowRight')
    await page.waitForURL('**/#photo=afternoon', { waitUntil: 'commit' })
    const pending = await dialog.evaluate(el => ({
      busy: el.querySelector('.viewer-image').ariaBusy,
      title: el.querySelector('header').innerText.trim().split(' ')[0],
      counter: el.querySelector('footer').innerText.includes('2 / 4'),
      camera: !!el.querySelector('[role="region"]:not([inert])')?.textContent.includes('Camera')
    }))
    gate.resolve()
    assert.deepEqual(pending, { busy: 'true', title: 'city', counter: true, camera: true })
    await dialog.locator('.viewer-image[aria-busy=false]').waitFor()
    assert.match(await dialog.getAttribute('aria-label'), /afternoon/)
    assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)))
    await page.keyboard.press('ArrowLeft')
    await details.waitFor()
    assert.equal(await details.getAttribute('aria-expanded'), 'false')
  })

  if (engine === 'chromium') test('窄屏横拖保留大部分画面，取消和切换减少动效都能稳定归位', async t => {
    const page = await visit(t, '/en/gallery/#photo=city', {
      baseURL: galleryUrl(), viewport: phone, isMobile: true, hasTouch: true
    })
    const frame = page.locator('.viewer-image[aria-busy="false"]')
    await frame.waitFor()
    const cdp = await page.context().newCDPSession(page)
    const { x, y, width, height } = await frame.boundingBox()
    const send = (type, fraction) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: fraction == null ? [] : [{ x: x + width * fraction, y: y + height / 2 }]
    })
    const shift = () => frame.evaluate(async el => {
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return el.querySelector('.viewer-slide').getBoundingClientRect().left - el.getBoundingClientRect().left
    })
    for (const reduced of [false, true]) {
      await send('touchStart', .9)
      await send('touchMove', .68)
      await send('touchMove', .32)
      await send('touchMove', .08)
      const dx = await shift()
      assert.ok(dx < -width * .15 && dx >= -width / 3, String(dx))
      if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' })
      await send('touchCancel')
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.viewer-slide')).transform === 'none')
      assert.ok(Math.abs(await shift()) < 1)
      assert.equal(new URL(page.url()).hash, '#photo=city')
    }
  })

  test('矮窗口的长目录在局部跟随，正文锚点不受干扰', async t => {
    const page = await visit(t, '/en/posts/meowstarmap-3-0/', { viewport: { width: 1100, height: 500 } })
    await page.evaluate(() => document.fonts.ready)
    const links = page.locator('.toc-link')
    for (const [index, preference] of [[-2, 'no-preference'], [0, 'reduce']]) {
      await page.emulateMedia({ reducedMotion: preference })
      const link = links.nth(index)
      const location = await link.evaluate(el => {
        const target = document.getElementById(decodeURIComponent(el.hash.slice(1)))
        target.scrollIntoView({ behavior: 'instant' })
        return scrollY
      })
      await page.waitForFunction(el => el.ariaCurrent === 'location', await link.elementHandle())
      const result = await link.evaluate(async el => {
        const rail = el.closest('ul')
        for (let i = 0; i < 40; i++) {
          await new Promise(requestAnimationFrame)
          const row = el.getBoundingClientRect()
          const box = rail.getBoundingClientRect()
          const covered = document.querySelector('[data-back-to-top]').getBoundingClientRect().top
          if (row.top >= box.top - 1 && row.bottom <= Math.min(box.bottom, covered) + 1) {
            return { visible: true, y: scrollY, clipped: rail.scrollHeight > rail.clientHeight }
          }
        }
        return { visible: false, y: scrollY }
      })
      assert.ok(result.visible && result.clipped && Math.abs(result.y - location) <= 1, JSON.stringify(result))
    }
  })

  test('复制失败后立即重试时显示进行中，重复按下不再写入', async t => {
    const page = await visit(t, '/en/posts/flashgaze-scoring-cli/', { viewport: phone }, p => p.addInitScript(() => {
      window.copies = 0
      Object.defineProperty(navigator, 'clipboard', { value: {
        writeText: async () => {
          if (++window.copies % 2) throw new Error('denied')
          return new Promise(resolve => { window.allowCopy = resolve })
        }
      } })
    }))
    await page.evaluate(() => document.fonts.ready)
    for (const selector of ['.code-copy-btn', '.copyright-copy-btn']) {
      const button = page.locator(selector).first()
      const result = await button.evaluate(async el => {
        const before = window.copies
        const width = el.offsetWidth
        el.click()
        await new Promise(requestAnimationFrame)
        el.click()
        el.click()
        const pending = { text: el.innerText.trim(), busy: el.ariaBusy, same: width === el.offsetWidth,
          failed: el.dataset.copied === 'false', writes: window.copies - before }
        window.allowCopy()
        return pending
      })
      assert.deepEqual(result, { text: 'Copying', busy: 'true', same: true, failed: false, writes: 2 })
      await page.waitForFunction(el => el.dataset.copied === 'true' && !el.ariaBusy, await button.elementHandle())
    }
  })

  test('留言连续重试保持键盘焦点，成功后列表平滑展开', async t => {
    let attempts = 0
    const page = await visit(t, '/en/guestbook/', { viewport: phone }, p =>
      p.route('**/api/site/comments?*', route => ++attempts < 3
        ? route.fulfill({ status: 503, body: '' })
        : route.fulfill({ json: { items: [
          { id: 'test', nickname: 'Visitor', content: 'A short local comment.', createdAt: '2025-09-19' },
          { id: 'test2', nickname: 'Visitor', content: 'Another comment.', createdAt: '2025-09-20' }
        ] } })))
    const list = page.locator('[data-comment-list]')
    const retry = list.getByRole('button')
    await retry.focus()
    await page.keyboard.press('Enter')
    await page.locator('[data-comment-list][aria-busy=false] button:enabled').waitFor()
    assert.ok(await retry.evaluate(el => document.activeElement === el))
    const frames = await retry.evaluate(async button => {
      const list = button.closest('[data-comment-list]')
      const start = list.offsetHeight
      button.click()
      const timeout = performance.now() + 4000
      while (!list.querySelector('article') && performance.now() < timeout) await new Promise(requestAnimationFrame)
      const middle = list.offsetHeight
      await Promise.allSettled(list.getAnimations().map(a => a.finished))
      return { start, middle, end: list.offsetHeight, focused: document.activeElement === list }
    })
    assert.ok(frames.focused && frames.middle < frames.end && frames.start < frames.end, JSON.stringify(frames))
  })

  if (engine === 'chromium') test('连续改词时搜索面板复用测量结果，退场层不反复触发布局', async t => {
    const page = await visit(t, '/en/posts/', { viewport: desktop })
    const session = await page.context().newCDPSession(page)
    await session.send('Performance.enable')
    const layouts = async () => (await session.send('Performance.getMetrics')).metrics
      .find(metric => metric.name === 'LayoutCount').value
    await page.keyboard.press('Control+k')
    const input = page.getByRole('combobox')
    await input.fill('nikki')
    await page.getByRole('option').first().waitFor()
    await page.getByRole('dialog').evaluate(async el => {
      await document.fonts.ready
      await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished))
    })
    const before = await layouts()
    const counts = await input.evaluate(el => {
      const list = document.getElementById('search-results')
      const sizes = []
      for (let i = 0; i < 4; i++) {
        for (const term of ['n', 'nikki', 'meow', 'zzzzzz', '']) {
          el.value = term
          el.dispatchEvent(new InputEvent('input', { bubbles: true }))
          sizes.push(list.childElementCount)
        }
      }
      return sizes
    })
    const total = await layouts() - before
    await session.detach()
    assert.ok(counts[0] > counts[2] && counts[2] > 0 && counts.at(-1) === 0)
    // 每次输入至多读取更新前后两次布局，另留首尾绘制余量。不依赖具体机器帧率。
    assert.ok(total <= counts.length * 2 + 4, counts.length + ' 次改词引发 ' + total + ' 次布局')
  })

  test('组词中关闭搜索会清理输入状态，快捷键可以再次打开', async t => {
    const page = await visit(t, '/posts/', { viewport: desktop })
    await page.keyboard.press('Control+k')
    const input = page.getByRole('combobox')
    await input.fill('摄影')
    await page.getByRole('option').first().waitFor()
    await input.evaluate(el => {
      el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
      el.value = 'she'
      document.querySelector('[data-search-close]').click()
    })
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    const state = await page.locator('#search-dialog').evaluate(el => ({
      leaving: el.hasAttribute('data-closing'), value: el.querySelector('input').value,
      rows: el.querySelectorAll('.search-result').length
    }))
    await page.keyboard.press('Control+k')
    assert.deepEqual({ ...state, reopened: await input.isVisible() },
      { leaving: false, value: '', rows: 0, reopened: true })
    assert.ok(await input.evaluate(el => el === document.activeElement))
  })

  test('搜索高亮从旧行移向新行，退场结果即时退出键盘导航', async t => {
    const page = await visit(t, '/en/posts/', { viewport: desktop })
    await page.keyboard.press('Control+k')
    const field = page.getByRole('combobox')
    await field.fill('nikki')
    await page.getByRole('option').nth(1).waitFor()
    const changed = await field.evaluate(async input => {
      const panel = input.closest('dialog')
      await Promise.allSettled(panel.getAnimations({ subtree: true }).map(a => a.finished))
      const list = document.getElementById('search-results')
      const next = list.children[1]
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      const active = input.getAttribute('aria-activedescendant') === next.id
      const gliding = next.getAnimations({ subtree: true }).some(animation =>
        animation.effect.getKeyframes().some(frame => /translate/.test(frame.transform)))
      input.value = 'zzzzzzzz'
      input.dispatchEvent(new InputEvent('input', { bubbles: true }))
      const leaving = panel.querySelector('[inert] .search-result-link')
      leaving?.focus()
      return { active, gliding, retained: !!leaving, focused: document.activeElement === input,
        options: list.childElementCount, expanded: input.ariaExpanded }
    })
    assert.deepEqual(changed, { active: true, gliding: true, retained: true, focused: true, options: 0, expanded: 'false' })
    await field.fill('nikki')
    await page.keyboard.press('ArrowDown')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await field.fill('zzzzzzzz')
    assert.equal(await page.locator('.search-panel .search-result-link').count(), 0)
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  })

  test('键盘打开搜索时首屏光斑停止，关闭后恢复指针跟随', async t => {
    const page = await visit(t, '/', { viewport: desktop })
    await page.locator('astro-island:not([ssr]) [data-hero]').waitFor()
    if (!await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches)) return
    const spot = page.locator('.hero-spotlight')
    await page.mouse.move(240, 227, { steps: 3 })
    await page.locator('.hero-spotlight[data-lit]').waitFor({ state: 'attached' })
    await page.keyboard.press('Control+k')
    await page.getByRole('combobox').waitFor()
    assert.equal(await spot.getAttribute('data-lit'), null)
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    await page.mouse.move(340, 295)
    await page.locator('.hero-spotlight[data-lit]').waitFor({ state: 'attached' })
  })

  test('窄屏首屏的距离和延迟一起缩短，正文列表不逐条追随滚动', async t => {
    const measure = async (width) => {
      const page = await visit(t, '/', { viewport: { width, height: 900 } })
      return page.locator('.hero-actions').evaluate(el => {
        // 页面 load 可能晚于入场结束。同步重播原样式，避免从已结束的动画中取帧。
        el.style.animationName = 'none'
        el.getAnimations()
        el.style.removeProperty('animation-name')
        const style = getComputedStyle(el)
        const animation = el.getAnimations().find(a => a instanceof CSSAnimation)
        const first = animation?.effect.getKeyframes()[0].transform
        return [parseFloat(style.animationDelay), first ? new DOMMatrix(first).m42 : 0]
      })
    }
    const [delay, shift] = await measure(1440)
    const [smallDelay, smallShift] = await measure(390)
    assert.ok(smallDelay < delay && smallShift < shift && smallShift > 0, [delay, shift, smallDelay, smallShift].join(','))
    const page = await visit(t, '/posts/', { viewport: { width: 780, height: 600 } })
    const tail = page.locator('.timeline-card').last()
    assert.ok(await tail.evaluate(async el => {
      await document.fonts.ready
      await new Promise(requestAnimationFrame)
      scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight + 32, behavior: 'instant' })
      for (let i = 0; i < 7; i++) {
        await new Promise(requestAnimationFrame)
        if (+getComputedStyle(el).opacity < 1) return false
      }
      return true
    }))
  })

  test('导航标记跟随悬停和键盘，移开后回到当前栏目', async t => {
    const page = await visit(t, '/tools/', { viewport: desktop })
    const nav = page.locator('.site-nav')
    const current = nav.locator('[aria-current]')
    const marker = nav.locator('.nav-marker')
    const at = link => link.evaluate(async el => {
      const line = document.querySelector('.nav-marker')
      await Promise.allSettled(line.getAnimations().map(a => a.finished))
      const center = node => { const box = node.getBoundingClientRect(); return box.x + box.width / 2 }
      return Math.abs(center(el) - center(line)) < 1.5
    })
    await page.evaluate(() => document.fonts.ready)
    const first = nav.locator('a').first()
    if (await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches)) {
      await first.hover()
      assert.ok(await at(first))
      await page.mouse.move(1, 1)
      assert.ok(await at(current))
    }
    await first.focus()
    await page.keyboard.press('Tab')
    assert.ok(await at(nav.locator('a').nth(1)))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.ok(await at(current))
    assert.equal(await marker.evaluate(el => el.getAnimations().length), 0)
  })

  test('工具卡片只响应实际按下的控件，辅助链接不带动整张卡', async t => {
    const page = await visit(t, '/tools/', { viewport: desktop })
    const card = page.locator('article[data-preview-path]').first()
    const action = card.locator('.primary-link > span')
    await action.scrollIntoViewIfNeeded()
    const box = await action.boundingBox()
    await page.mouse.move(box.x + 18, box.y + box.height / 2)
    await page.mouse.down()
    assert.ok(await action.evaluate(el => el.hasAttribute('data-glow')))
    assert.ok(await action.evaluate(el => el.matches(':active')), '按钮自身应命中按压')
    await page.mouse.move(1, 1)
    await page.mouse.up()
    await action.evaluate(el => Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)))
    const cardBox = await card.boundingBox()
    await page.mouse.move(cardBox.x + 20, cardBox.y + 40)
    await page.mouse.down()
    const pressed = await action.evaluate(async el => {
      await Promise.allSettled(el.getAnimations().map(a => a.finished))
      return { parent: el.closest('a').matches(':active'), scale: parseFloat(getComputedStyle(el).scale) || 1 }
    })
    await page.mouse.move(1, 1)
    await page.mouse.up()
    assert.deepEqual(pressed, { parent: true, scale: 1 })
    await card.locator('a[href$="#changelog"]').hover()
    const lifted = await card.evaluate(async el => {
      await Promise.allSettled(el.getAnimations().map(a => a.finished))
      return el.getBoundingClientRect().top - el.offsetTop - el.offsetParent.getBoundingClientRect().top
    })
    assert.ok(Math.abs(lifted) < 1.5, '辅助链接悬停不触发主卡片的抬升')
  })

  test('喵星图手机切换流程平滑改变高度，快速改选后可继续展开', async t => {
    const page = await visit(t, '/en/tools/meowstarmap/', { viewport: phone })
    const group = page.locator('#overview .ms-picker')
    await group.locator('[name="ms-tour"]:checked').focus()
    const sizes = await group.evaluate(async el => {
      await document.fonts.ready
      const heights = [el.offsetHeight]
      el.querySelector('[value="import"]').click()
      for (let i = 0; i < 20; i++) {
        await new Promise(requestAnimationFrame)
        heights.push(el.offsetHeight)
      }
      return heights
    })
    assert.ok(sizes.some(h => h < sizes[0] - 2 && h > sizes.at(-1) + 2), JSON.stringify(sizes))
    await group.evaluate(el => {
      for (const key of ['plugins', 'camera', 'gallery', 'camera']) el.querySelector('[value="' + key + '"]').click()
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await group.locator('[data-screenshot]:visible').getAttribute('data-screenshot'), 'camera')
    await group.locator('summary:visible').click()
    assert.ok(await group.evaluate(el => el.offsetHeight > el.querySelector('.ms-choice').offsetHeight + 550))
    if (await page.evaluate(() => matchMedia('(hover:hover)').matches)) {
      const image = group.locator('[data-screenshot="camera"] img')
      await image.hover()
      assert.ok(await image.evaluate(el => ['none', '1'].includes(getComputedStyle(el).scale)))
    }
  })

  test('技术说明折叠可以从当前帧反向展开，插件组保留互斥', async t => {
    const page = await visit(t, '/tools/meowstarmap/', { viewport: desktop })
    const entry = page.locator('.ms-file-notes details').first()
    const result = await entry.evaluate(async el => {
      const button = el.querySelector('summary')
      const closed = el.offsetHeight
      const tick = () => new Promise(requestAnimationFrame)
      button.click()
      await tick(); await tick(); await tick()
      const middle = el.offsetHeight
      button.click()
      const reversed = el.offsetHeight
      await tick()
      button.click()
      await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished))
      return [closed, middle, reversed, el.offsetHeight]
    })
    const [closed, middle, reversed, opened] = result
    assert.ok(closed < middle && middle < opened && Math.abs(middle - reversed) < 3, JSON.stringify(result))
    const group = page.locator('.ms-panel:visible .catalog')
    await group.locator('summary').nth(1).click()
    await group.evaluate(el => Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)))
    assert.equal(await group.locator('details[open]').count(), 1)
    assert.ok(await group.locator('details').nth(1).evaluate(el => el.open))
  })

  test('原生展开折叠项后，下一次激活能正确收回且同步读屏状态', async t => {
    const page = await visit(t, '/tools/meowstarmap/', { viewport: desktop, reducedMotion: 'reduce' })
    const actions = await page.locator('[data-changelog] details').first().evaluate(async el => {
      const summary = el.querySelector('summary')
      summary.click()
      const toggled = new Promise(resolve => el.addEventListener('toggle', resolve, { once: true }))
      el.open = true
      await toggled
      const expanded = summary.ariaExpanded
      summary.click()
      return { expanded, open: el.open, collapsed: summary.ariaExpanded === 'false' }
    })
    assert.deepEqual(actions, { expanded: 'true', open: false, collapsed: true })
  })

  test('浏览器切换互斥折叠项时，组件跟随原生状态且旧动画不会重开', async t => {
    const page = await visit(t, '/en/tools/meowstarmap/', { viewport: desktop })
    const group = page.locator('.ms-panel:visible .catalog')
    const states = await group.evaluate(async el => {
      const [first, second] = el.querySelectorAll('details')
      const state = () => [first, second].map(item =>
        [item.open, item.querySelector('summary').ariaExpanded, !!item.querySelector('[inert]')])
      const settle = async () => {
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished))
        await new Promise(requestAnimationFrame)
      }
      second.querySelector('summary').click()
      await settle()
      first.open = true
      await settle()
      const switched = state()
      first.querySelector('summary').click()
      await settle()
      second.querySelector('summary').click()
      await new Promise(requestAnimationFrame)
      second.open = false
      await settle()
      return [switched, state()]
    })
    const closed = [false, 'false', false]
    assert.deepEqual(states, [[[true, 'true', false], closed], [closed, closed]])
  })

  if (engine === 'chromium') test('灯箱返回首页只衔接实际显示的照片，换图未完成时不配错缩略图', async t => {
    const page = await visit(t, '/', { baseURL: galleryUrl(), viewport: desktop })
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const source = page.locator('[data-home-photo][href$="=city"]')
    for (const pending of [false, true]) {
      await source.scrollIntoViewIfNeeded()
      if (pending) {
        await page.route(/\/bg\/day\.webp(\?|$)/, async route => {
          await gate.promise
          await route.continue()
        })
      }
      await source.click({ noWaitAfter: true })
      await page.locator('.viewer-image[aria-busy=false]').waitFor()
      await page.locator('[data-paired-photo]').waitFor({ state: 'detached' })
      if (pending) {
        await page.keyboard.press('ArrowRight')
        await page.locator('.viewer-image[aria-busy=true]').waitFor()
      }
      await page.evaluate(() => {
        sessionStorage.removeItem('returning')
        window.addEventListener('pageswap', event => {
          if (!event.viewTransition) return
          const image = document.querySelector('[data-paired-photo]')
          sessionStorage.setItem('returning', image ? image.getAttribute('src') : 'none')
        }, { once: true })
      })
      await page.goBack({ waitUntil: 'commit' })
      if (pending) gate.resolve()
      await source.waitFor()
      const paired = await page.evaluate(() => sessionStorage.getItem('returning'))
      if (pending) assert.equal(paired, 'none')
      else assert.match(paired, /night\.webp/)
      await page.locator('[data-paired-photo]').waitFor({ state: 'detached' })
    }
  })

  if (engine === 'chromium') test('同页重复入口只从点击的侧栏转场，目标不再重播入场', async t => {
    const page = await visit(t, '/tools/', { viewport: desktop }, p => p.addInitScript(() => {
      window.addEventListener('pagereveal', event => {
        if (!event.viewTransition) return
        event.viewTransition.ready.then(() => {
          window.arrivals = document.querySelector('.ms-hero')?.getAnimations({ subtree: true })
            .filter(a => a instanceof CSSAnimation).map(a => a.animationName)
        }).catch(() => {})
      })
    }))
    const sidebar = page.locator('.sidebar-link[href="/tools/meowstarmap/"]')
    await sidebar.evaluate(link => {
      window.addEventListener('pageswap', () => {
        const paired = document.querySelectorAll('[data-paired]')
        sessionStorage.setItem('source', String(paired.length === 1 && paired[0] === link))
      })
    })
    await sidebar.click()
    await page.waitForURL('**/tools/meowstarmap/')
    assert.equal(await page.evaluate(() => sessionStorage.getItem('source')), 'true')
    await page.waitForFunction(() => Array.isArray(window.arrivals))
    assert.deepEqual(await page.evaluate(() => window.arrivals), [])
    await page.goBack()
    await sidebar.waitFor()
    await page.locator('[data-paired]').waitFor({ state: 'detached' })
  })

  test('喵星图连续改选未加载的截图，保留上一张画面直到最终选择解码', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const page = await visit(t, '/tools/meowstarmap/', { viewport: desktop }, p =>
      p.route(/\/meowstarmap\/(grid|list)(-720)?\.webp/, async route => {
        await gate.promise
        await route.continue()
      }), 'domcontentloaded')
    const gallery = page.locator('.ms-gallery')
    const active = gallery.locator('[data-screenshot]:visible')
    await active.locator('img').evaluate(img => img.decode())
    const pixels = []
    for (const id of ['grid', 'list']) {
      await gallery.locator('[value="' + id + '"]').click()
      pixels.push(await active.evaluate(async el => {
        for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
        return !!el.querySelector('canvas')?.offsetWidth || !!el.querySelector('img').naturalWidth
      }))
    }
    gate.resolve()
    assert.deepEqual(pixels, [true, true])
    await active.locator('img').evaluate(img => img.decode())
    await gallery.locator('canvas').waitFor({ state: 'detached' })
    assert.equal(await active.getAttribute('data-screenshot'), 'list')
  })

  test('截图弹窗窄屏留出关闭区域，原图完全放得下时不提供无效放大', async t => {
    const page = await visit(t, '/en/tools/meowstarmap/', { viewport: { width: 320, height: 660 } })
    const opener = page.locator('.ms-gallery [data-screenshot]:visible')
    await opener.click()
    const viewer = page.locator('#ms-viewer')
    const zoom = viewer.locator('[data-zoom]')
    await viewer.locator('img:not([hidden])').waitFor()
    const gaps = await viewer.evaluate(el => {
      const box = el.querySelector('.ms-window').getBoundingClientRect()
      return [box.x, el.clientWidth - box.right]
    })
    await zoom.click()
    assert.equal(await zoom.getAttribute('aria-pressed'), 'true')
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.waitForFunction(() => document.querySelector('#ms-viewer .ms-viewport').clientWidth === 1440)
    const large = await zoom.evaluate(async el => {
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return [el.disabled, el.ariaPressed]
    })
    assert.deepEqual(large, [true, 'false'])
    assert.ok(gaps.every(space => space >= 8), JSON.stringify(gaps))
    await page.setViewportSize(phone)
    await viewer.locator('[data-zoom]:enabled').waitFor()
    await page.keyboard.press('Escape')
    await viewer.waitFor({ state: 'hidden' })
    assert.ok(await opener.evaluate(el => document.activeElement === el))
  })

  test('截图原图挂起时仍有画面，加载与缩放不挪动关闭按钮', async t => {
    const page = await visit(t, '/tools/meowstarmap/', { viewport: desktop })
    const opener = page.locator('.ms-gallery [data-screenshot]:visible')
    await opener.locator('img').evaluate(img => img.decode())
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    await page.route(await opener.getAttribute('href'), async route => {
      await gate.promise
      await route.continue()
    }, { times: 1 })
    await opener.focus()
    await page.keyboard.press('Enter')
    const viewer = page.locator('#ms-viewer')
    const close = viewer.locator('[data-close]')
    await close.waitFor()
    const position = () => close.evaluate(el => {
      const rect = el.getBoundingClientRect()
      return [rect.left, rect.top]
    })
    const start = await position()
    const preview = await viewer.locator('.ms-viewport').evaluate(el => ({
      height: el.clientHeight,
      pixels: [...el.querySelectorAll('img, canvas')].some(layer =>
        (layer.naturalWidth || layer instanceof HTMLCanvasElement && layer.width) && layer.offsetHeight)
    }))
    gate.resolve()
    assert.ok(preview.height > 500 && preview.pixels, JSON.stringify(preview))
    await page.waitForFunction(() => document.querySelector('#ms-viewer img')?.naturalWidth === 1440 &&
      !document.querySelector('#ms-viewer [aria-busy="true"]'))
    const ready = await position()
    await viewer.locator('[data-zoom]').click()
    const viewport = viewer.locator('.ms-viewport')
    assert.ok(await viewport.evaluate(el => el.scrollTop > 0 && el.scrollLeft > 0), '工具栏放大时保持画面中心')
    for (const point of [ready, await position()]) {
      assert.ok(point.every((value, i) => Math.abs(value - start[i]) <= 1), [start, point].join(' → '))
    }
    const exits = await close.evaluate(el => {
      el.click()
      return el.closest('dialog').open
    })
    assert.ok(exits, '保持模态直到退场结束')
    await viewer.waitFor({ state: 'hidden' })
    assert.ok(await opener.evaluate(el => document.activeElement === el))
  })

  test('手机跨行筛选时选中背景留在目标行，远处照片就地显示', async t => {
    const page = await visit(t, '/en/gallery/', { baseURL: galleryUrl(), viewport: phone, hasTouch: true })
    await page.locator('astro-island:not([ssr]) [data-gallery-grid]').waitFor()
    const samples = await page.evaluate(async () => {
      await document.fonts.ready
      const option = document.querySelector('[data-category="other"]')
      const target = document.querySelector('[data-photo-id="last"]')
      const start = target.getBoundingClientRect().top
      const rows = []
      option.click()
      for (let i = 0; i < 24; i++) {
        await new Promise(requestAnimationFrame)
        const marker = option.querySelector('[aria-hidden="true"]')
        rows.push([Math.abs(marker.getBoundingClientRect().top - option.getBoundingClientRect().top),
          target.getBoundingClientRect().top])
      }
      return { start, rows }
    })
    assert.ok(samples.start > phone.height)
    assert.ok(samples.rows.every(([gap]) => gap < 3), '选中背景不能穿过其它行的文字')
    assert.ok(samples.rows.every(([, top]) => top < phone.height), '避免从屏外长距离滑入')
  })
}
