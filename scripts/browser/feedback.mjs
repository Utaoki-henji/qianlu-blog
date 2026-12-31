import assert from 'node:assert/strict'
import { test } from 'node:test'

const phone = { width: 390, height: 844 }

export function feedbackTests(visit, engine) {
  test('复制立刻反馈文字，超过等待阈值才显示转圈，减少动效保持静止', async t => {
    const page = await visit(t, '/posts/nikki-graphics-settings/', { viewport: phone }, p =>
      p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: {
        writeText: () => new Promise(resolve => { window.completeCopy = resolve })
      } })))
    const button = page.locator('[data-copy-link]')
    const pending = await button.evaluate(el => {
      el.click()
      const circle = getComputedStyle(el.querySelector('.copy-icons'), '::after')
      return [el.textContent.trim(), el.ariaBusy, circle.opacity, parseFloat(circle.animationDelay)]
    })
    assert.deepEqual(pending, ['复制中', 'true', '0', .15])
    await page.waitForFunction(() =>
      getComputedStyle(document.querySelector('[data-copy-link] .copy-icons'), '::after').opacity === '1')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() =>
      getComputedStyle(document.querySelector('[data-copy-link] .copy-icons'), '::after').animationName === 'none')
    await page.evaluate(() => window.completeCopy())
    await page.locator('[data-copy-link][data-copied=true]:not([aria-busy])').waitFor()
  })

  test('长距离锚点只在最终标题进入视口后提示，减少动效时即时定位', async t => {
    const page = await visit(t, '/', { viewport: { width: 1280, height: 720 } })
    await page.locator('astro-island:not([ssr]) .hero-btn-ghost').waitFor()
    await page.evaluate(async () => {
      await document.fonts.ready
      window.landings = []
      document.addEventListener('animationstart', e => {
        if (e.animationName === 'focus-heading') {
          window.landings.push({ id: e.target.id, top: e.target.getBoundingClientRect().top })
        }
      })
      document.querySelector('.hero-btn-primary').click()
      document.querySelector('.hero-btn-ghost').click()
    })
    await page.waitForFunction(() => window.landings.length)
    const events = await page.evaluate(() => window.landings)
    assert.equal(events.length, 1)
    assert.ok(events[0].id === 'latest-title' && events[0].top > 50 && events[0].top < 300)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('.hero-btn-primary').evaluate(el => el.click())
    await page.waitForFunction(() => location.hash === '#tools' && !document.querySelector('[data-arrived]'))
  })

  test('展开期间内容变高时重新计算终点，避免结束帧跳动', async t => {
    const page = await visit(t, '/tools/flashgaze/', { viewport: phone })
    const details = page.locator('[data-changelog] details:not([open])').first()
    const frames = await details.evaluate(async el => {
      await document.fonts.ready
      const frame = () => new Promise(requestAnimationFrame)
      el.querySelector('summary').click()
      const panel = el.querySelector('.changelog-content')
      await frame()
      await frame()
      const original = parseFloat(panel.getAnimations()[0].effect.getKeyframes().at(-1).height)
      panel.firstElementChild.style.paddingBottom = '120px'
      const heights = []
      for (let i = 0; i < 120 && panel.getAnimations().length; i++) {
        await frame()
        heights.push(panel.offsetHeight)
      }
      return { heights, original, end: panel.offsetHeight }
    })
    assert.ok(frames.end > frames.original + 115)
    assert.ok(frames.heights.some(h => h > frames.original && h < frames.end - 1), JSON.stringify(frames))
  })

  test('改词时选中背景接续上一行的可见位置，同时提交新的首条结果', async t => {
    const page = await visit(t, '/en/posts/', { viewport: { width: 1366, height: 900 } })
    await page.keyboard.press('Control+k')
    const field = page.getByRole('combobox')
    await field.fill('nikki')
    await page.getByRole('option').nth(2).waitFor()
    await field.press('ArrowDown')
    const state = await field.evaluate(async input => {
      const panel = input.closest('.search-panel')
      const settle = () => Promise.allSettled(panel.getAnimations({ subtree: true }).map(a => a.finished))
      await document.fonts.ready
      await settle()
      const top = () => panel.querySelector('.search-highlight').getBoundingClientRect().top
      const before = top()
      input.value = 'nikk'
      input.dispatchEvent(new InputEvent('input', { bubbles: true }))
      const first = top()
      const active = input.getAttribute('aria-activedescendant')
      await settle()
      return { before, first, active, after: top() }
    })
    assert.equal(state.active, 'search-result-0')
    assert.ok(state.before - state.after > 40 && Math.abs(state.first - state.before) < 3, JSON.stringify(state))
  })

  test('正文末尾到达视口底部时阅读完成，异步评论不影响当前进度', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const page = await visit(t, '/posts/nikki-graphics-settings/', { viewport: { width: 1440, height: 900 } }, p =>
      p.route('**/api/site/comments?*', async route => {
        await gate.promise
        await route.fulfill({ json: { items: Array.from({ length: 4 }, () =>
          ({ nickname: 'Visitor', content: 'Sample', createdAt: '2025-05-01' })) } })
      }), 'domcontentloaded')
    await page.locator('.prose').evaluate(async el => {
      await document.fonts.ready
      el.scrollIntoView({ block: 'end', behavior: 'instant' })
    })
    const progress = () => page.locator('[data-reading-progress] > span').evaluate(async el => {
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return el.getBoundingClientRect().width / el.parentElement.offsetWidth
    })
    assert.ok(await progress() > .999)
    await page.evaluate(() => scrollTo({ top: scrollY / 2, behavior: 'instant' }))
    const middle = await progress()
    gate.resolve()
    await page.locator('[data-comment-list] article').first().waitFor({ state: 'attached' })
    assert.ok(Math.abs(middle - .5) < .01 && Math.abs(await progress() - middle) < .001)
  })

  test('工具卡次要链接的悬停和键盘聚焦仅强调自身', async t => {
    const page = await visit(t, '/tools/', { viewport: { width: 1440, height: 900 } })
    const card = page.locator('article[data-preview-path]').first()
    const action = card.locator('a[href$="#changelog"]')
    await action.scrollIntoViewIfNeeded()
    const state = () => card.evaluate(async el => {
      await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished))
      return [getComputedStyle(el).borderColor, getComputedStyle(el.querySelector('h2')).color]
    })
    const rest = await state()
    await action.hover()
    assert.deepEqual(await state(), rest)
    await page.mouse.move(1, 1)
    await action.focus()
    assert.deepEqual(await state(), rest)
  })

  test('改词保留同一篇文章，从旧行位置滑至新排名，减少动效时立即落位', async t => {
    const items = ['Amber horizon', 'Mint garden', 'Daylight', 'Twilight'].map((title, i) => ({
      lang: 'en', title, category: 'Photo', tags: [], url: '/en/posts/example-' + i + '/',
      description: 'A photo story', bodyText: 'amber mint'
    }))
    const page = await visit(t, '/en/posts/', { viewport: { width: 1366, height: 900 } }, p =>
      p.route('**/search-index.json', route => route.fulfill({ json: items })))
    await page.locator('[data-search-open]').click()
    const input = page.getByRole('combobox')
    await input.fill('amber')
    await page.getByRole('option').nth(3).waitFor()
    const swap = async value => input.evaluate(async (field, value) => {
      const panel = field.closest('.search-panel')
      const list = document.getElementById('search-results')
      await document.fonts.ready
      await Promise.allSettled(panel.getAnimations({ subtree: true }).map(a => a.finished))
      const row = list.children[1]
      const link = row.querySelector('a[data-preview-link]')
      const start = row.getBoundingClientRect().top
      field.value = value
      field.dispatchEvent(new InputEvent('input', { bubbles: true }))
      const moving = row.getAnimations().some(a => a.effect.getKeyframes().some(f => /translate/.test(f.transform)))
      const retained = list.firstElementChild === row && row.querySelector('a') === link
      const active = field.getAttribute('aria-activedescendant') === row.id
      const origin = parseFloat(getComputedStyle(panel).transformOrigin) / panel.offsetWidth
      await Promise.allSettled(row.getAnimations().map(a => a.finished))
      return { retained, active, moving, origin, distance: start - row.getBoundingClientRect().top }
    }, value)
    const first = await swap('mint')
    assert.ok(first.retained && first.active && first.moving && first.distance > 40, JSON.stringify(first))
    assert.ok(first.origin > .5, '从导航栏搜索按钮所在的一侧展开')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const second = await swap('amber')
    assert.ok(second.retained && second.active && !second.moving && second.distance > 40, JSON.stringify(second))
  })

  test('首次加载可见留言时从原高度展开，不移走键盘焦点', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const page = await visit(t, '/en/guestbook/', { viewport: phone }, p =>
      p.route('**/api/site/comments?*', async route => {
        await gate.promise
        await route.fulfill({ json: { items: [
          { nickname: 'Visitor', content: 'One local comment.', createdAt: '2025-05-01' },
          { nickname: 'Visitor', content: 'A second comment.', createdAt: '2025-05-02' }
        ] } })
      }))
    const list = page.locator('[data-comment-list]')
    await list.evaluate(el => {
      document.querySelector('[data-search-open]').focus()
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      const observer = new MutationObserver(() => {
        if (!el.querySelector('article')) return
        observer.disconnect()
        window.commentEntrance = el.getAnimations().some(a => a.effect.getKeyframes().some(f => f.height))
      })
      observer.observe(el, { childList: true })
    })
    gate.resolve()
    await list.locator('article').nth(1).waitFor()
    assert.ok(await page.evaluate(() => window.commentEntrance && document.activeElement.hasAttribute('data-search-open')))
    assert.equal(await list.getAttribute('aria-busy'), 'false')
  })

  for (const [path, endpoint, first, second, initial, edited] of [
    ['/guestbook/', 'comments', 'nickname', 'content', 'First message', 'New draft'],
    ['/en/links/', 'friend-applications', 'name', 'url', 'https://one.example/', 'https://two.example/']
  ]) {
    test(path + ' 校验提示跟随错误字段，提交成功保留等待期间的新草稿与焦点', async t => {
      const gate = Promise.withResolvers()
      t.after(gate.resolve)
      const page = await visit(t, path, { viewport: phone }, p =>
        p.route('**/api/site/' + endpoint, async route => {
          await gate.promise
          await route.fulfill({ status: 201, json: {} })
        }))
      const form = page.locator('form')
      const submit = form.locator('[type=submit]')
      const edit = form.locator('[name="' + second + '"]')
      await submit.click()
      const hint = form.locator('[aria-invalid=true] + .form-error-hint')
      await hint.waitFor()
      assert.equal(await hint.getAttribute('aria-hidden'), 'true')
      assert.equal(await hint.textContent(), await form.getByRole('status').textContent())
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await form.locator('[name="' + first + '"]').fill('Visitor')
      await form.locator('.form-error-hint').waitFor({ state: 'detached' })
      await edit.fill(initial)
      await submit.click()
      await page.locator('form[aria-busy=true]').waitFor()
      await edit.fill(edited)
      gate.resolve()
      await form.locator('[data-state=ok]').waitFor()
      assert.equal(await edit.inputValue(), edited)
      assert.ok(await edit.evaluate(el => document.activeElement === el))
      assert.equal(await form.getByRole('status').evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    })
  }

  if (engine === 'chromium') test('无脚本时公开表单说明可见，未绑定的提交按钮不接收输入', async t => {
    const page = await visit(t, '/guestbook/', { viewport: phone, javaScriptEnabled: false })
    for (const path of ['/guestbook/', '/en/links/']) {
      if (path !== '/guestbook/') await page.goto(path)
      assert.ok(await page.locator('main noscript p').isVisible())
      assert.equal(await page.locator('form').isVisible(), false)
    }
  })
}
