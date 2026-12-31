import assert from 'node:assert/strict'
import { test } from 'node:test'

export function meowTests(visit) {
  const pick = async (page, name, value) =>
    page.locator('label:has(input[name="ms-' + name + '"][value="' + value + '"])').click()

  test('瞬选灵眸选框先跟随键盘，慢图只在当前选中且解码完成后接替头像', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const page = await visit(t, '/en/tools/flashgaze/', { viewport: { width: 390, height: 844 } }, p =>
      p.route(/\/meowstarmap\/sample-02(-160|-320)?\.webp/, async route => {
        await gate.promise
        await route.continue()
      }), 'domcontentloaded')
    const preview = page.locator('#avatar-preview[data-enhanced]')
    await preview.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => document.querySelector('#avatar-preview [data-frame="01"] img').naturalWidth > 0)
    await preview.locator('[data-frame="01"] img').evaluate(img => img.decode())
    const selected = preview.locator('[aria-hidden="false"][data-frame]')
    const input = page.locator('[name="avatar-frame"]:checked')
    await input.focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await input.inputValue(), '02')
    assert.equal(await preview.getAttribute('aria-busy'), 'true')
    assert.equal(await selected.getAttribute('data-frame'), '01')
    await page.keyboard.press('ArrowLeft')
    gate.resolve()
    await page.waitForFunction(() => document.querySelector('#avatar-preview [data-frame="02"] img').naturalWidth > 0)
    await preview.locator('[data-frame="02"] img').evaluate(img => img.decode())
    assert.equal(await selected.getAttribute('data-frame'), '01')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.keyboard.press('ArrowRight')
    await preview.locator('[data-frame="02"][aria-hidden="false"]').waitFor()
    assert.equal(await preview.getAttribute('aria-busy'), null)
    assert.equal(await preview.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    assert.ok(await input.evaluate(el => document.activeElement === el))
  })

  test('暖暖诊所悬停、触摸和键盘读取同一秒的三组原始样本', async t => {
    const page = await visit(t, '/tools/nikki-doctor/', { viewport: { width: 1280, height: 800 }, hasTouch: true })
    const report = page.locator('[data-project-flow="nikki-doctor"]')
    const slider = report.getByRole('slider', { name: '采样时间' })
    const read = () => report.locator('.reading').allTextContents()
    const cursor = report.locator('.cursor')
    await slider.waitFor()
    assert.equal(await slider.inputValue(), '18')
    assert.deepEqual(await read(), ['139 ms', '2.5 %', '60 FPS'])
    await slider.press('ArrowLeft')
    assert.equal(await slider.inputValue(), '16')
    assert.deepEqual(await read(), ['40 ms', '1 %', '58 FPS'])
    await cursor.scrollIntoViewIfNeeded()
    const { width } = await cursor.boundingBox()
    await cursor.hover({ position: { x: width * 2 / 3, y: 20 } })
    assert.deepEqual(await read(), ['144 ms', '4 %', '59 FPS'])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 700 })
    await cursor.tap({ position: { x: 1, y: 20 } })
    assert.equal(await slider.inputValue(), '0')
    assert.deepEqual(await read(), ['36 ms', '0 %', '60 FPS'])
    await slider.press('End')
    assert.match(await slider.getAttribute('aria-valuetext'), /^30 s.*142 ms.*0 %.*60 FPS$/)
    assert.ok(await report.evaluate(el => !el.querySelector('.plots').getAnimations({ subtree: true }).length &&
      document.documentElement.scrollWidth <= innerWidth))
  })

  test('喵星图切换更新示例时关闭外层或改变布局会收尾，重开保留选择', async t => {
    const page = await visit(t, '/tools/meowstarmap/', { viewport: { width: 390, height: 844 } })
    const group = page.locator('[data-maintenance="updates"]')
    await group.locator('summary').click()
    await group.locator('[name="ms-update-stage"]:checked').waitFor()
    const closed = await group.evaluate(async details => {
      await Promise.allSettled(details.getAnimations({ subtree: true }).map(a => a.finished))
      const choice = details.querySelector('[name="ms-update-stage"][value="fail"]')
      choice.click()
      const result = document.getElementById(choice.getAttribute('aria-controls'))
      const animation = result.getAnimations()[0]
      animation.pause()
      const closed = new Promise(resolve => details.addEventListener('toggle', resolve, { once: true }))
      details.open = false
      await closed
      return [animation.playState, choice.checked]
    })
    assert.deepEqual(closed, ['idle', true])
    await group.locator('summary').click()
    await group.locator('#ms-update-stage-fail').waitFor()
    await group.evaluate(root => {
      root.querySelector('[name="ms-update-stage"][value="check"]').click()
      root.querySelector('#ms-update-stage-check').getAnimations()[0].pause()
    })
    await page.setViewportSize({ width: 1024, height: 800 })
    await page.waitForFunction(() => !document.getElementById('ms-update-stage-check').getAnimations().length)
    assert.equal(await group.locator('label:has(.ms-selection) input').inputValue(), 'check')
  })

  test('喵星图参数和样片连续改选时只更新内层选择，减少动效立即收尾', async t => {
    const page = await visit(t, '/tools/meowstarmap/', { viewport: { width: 390, height: 844 } })
    const settings = page.locator('[data-ms-selector="line"]')
    await settings.scrollIntoViewIfNeeded()
    const fields = await settings.evaluate(root => {
      const pick = value => root.querySelector('[value="' + value + '"]').click()
      pick('lens')
      pick('light')
      const marker = root.querySelector('.ms-selection')
      return [marker.closest('label').querySelector('input').value, marker.getAnimations().length,
        root.querySelector('#field-light').getAnimations().length, root.querySelector('#field-lens').getAnimations().length]
    })
    assert.deepEqual(fields, ['light', 1, 1, 0])
    await pick(page, 'tour', 'selection')
    const album = page.locator('[data-sample-album]')
    await album.scrollIntoViewIfNeeded()
    const counts = await album.evaluate(root => {
      root.querySelector('[data-select-all]').click()
      root.querySelector('[name="ms-top-rated"]').click()
      const total = root.querySelector('[data-total]')
      const count = root.querySelector('[data-count]')
      return [count.textContent, total.textContent, count.getAnimations().length, total.getAnimations().length,
        root.querySelectorAll('.print:not([hidden])').length, root.querySelectorAll('input[name="ms-photo"]:checked').length]
    })
    assert.deepEqual(counts, ['2', '2', 1, 1, 2, 4])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await album.locator('[name="ms-top-rated"]').uncheck()
    assert.equal(await album.locator('[name="ms-photo"]:checked:visible').count(), 4)
    assert.equal(await album.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    await pick(page, 'tour', 'camera')
    assert.ok(await page.locator('#field-light').isVisible())
  })

  test('喵星图连续调整剪辑时间再切工作区，字幕、选中标记和临时层始终对应当前工作区', async t => {
    const page = await visit(t, '/en/tools/meowstarmap/', { viewport: { width: 1024, height: 768 } })
    await pick(page, 'plugins', 'create')
    await page.locator('[data-plugin="editor"] summary').click()
    const editor = page.locator('[data-plugin-demo="editor"]')
    await editor.locator('[data-editor-timeline]').waitFor()
    const result = await editor.evaluate(root => {
      const pick = (name, value) => root.querySelector('[name="ms-' + name + '"][value="' + value + '"]').click()
      for (const time of ['4', '1', '7']) pick('editor-time', time)
      const moving = root.querySelector('[data-time="7"]').offsetHeight > 0
      pick('editor', 'edit')
      const cleared = !root.querySelector('canvas')
      pick('editor', 'studio')
      return [moving, cleared, root.querySelector('[data-time="7"]').offsetHeight > 0,
        ...Array.from(root.querySelectorAll('.ms-selection'), el => el.closest('label').querySelector('input').value)]
    })
    assert.deepEqual(result, [true, true, true, 'studio', '7'])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => !document.querySelector('[data-plugin-demo="editor"]').getAnimations({ subtree: true }).length)
    assert.ok(await page.locator('[name="ms-plugins"][value="create"]').isChecked())
    assert.equal(await editor.locator('[data-workspace]:visible').count(), 1)
  })

  test('喵星图切换截图后立即放大，慢网下沿用可见画面并在提前关闭后清理', async t => {
    const gate = Promise.withResolvers()
    t.after(gate.resolve)
    const page = await visit(t, '/tools/meowstarmap/', { viewport: { width: 1440, height: 900 } }, p =>
      p.route(/\/meowstarmap\/grid(-720)?\.webp/, async route => {
        await gate.promise
        await route.continue()
      }), 'domcontentloaded')
    const gallery = page.locator('.ms-gallery')
    await gallery.locator('[data-screenshot]:visible img').evaluate(img => img.decode())
    await pick(page, 'layout', 'grid')
    const shot = gallery.locator('[data-screenshot="grid"]')
    await shot.locator('canvas').waitFor()
    await shot.click()
    const viewer = page.locator('#ms-viewer')
    await viewer.locator('canvas').waitFor()
    assert.equal(await viewer.locator('[aria-busy="true"]').count(), 1)
    await page.keyboard.press('Escape')
    await viewer.waitFor({ state: 'hidden' })
    gate.resolve()
    await shot.locator('canvas').waitFor({ state: 'detached' })
    assert.equal(await viewer.locator('img, canvas').count(), 0)
    assert.ok(await shot.evaluate(el => el === document.activeElement))
  })

  test('喵星图双语导览的首屏、正文和目录边缘对齐，展开插件与文件操作不溢出', async t => {
    for (const prefix of ['', '/en']) {
      const page = await visit(t, prefix + '/tools/meowstarmap/', {
        reducedMotion: 'reduce', viewport: { width: 320, height: 700 }
      })
      await page.waitForFunction(() => document.fonts.status === 'loaded')
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        const result = await page.evaluate(() => {
          const rect = selector => document.querySelector(selector).getBoundingClientRect()
          const hero = rect('.ms-hero')
          const body = rect('#overview')
          const end = rect('[data-meow] aside')
          const issues = []
          if (Math.abs(hero.left - body.left) > 1 ||
              Math.abs(hero.right - (end.width ? end.right : body.right)) > 1) issues.push('columns')
          const check = name => {
            if (document.documentElement.scrollWidth > innerWidth) issues.push(name)
          }
          check('initial')
          for (const details of document.querySelectorAll('.ms-file-notes details, [data-maintenance]')) {
            details.open = true
            check(details.querySelector('summary').innerText)
            details.open = false
          }
          for (const tab of document.querySelectorAll('[name="ms-plugins"]')) {
            tab.checked = true
            const panel = document.getElementById(tab.getAttribute('aria-controls'))
            for (const item of panel.querySelectorAll('[data-plugin]')) {
              item.open = true
              if (!item.querySelector('[data-plugin-demo]').offsetHeight) issues.push(item.dataset.plugin + ' hidden')
              check(item.dataset.plugin)
            }
          }
          return issues
        })
        assert.deepEqual(result, [], prefix + ' at ' + width + 'px')
      }
    }
  })

  test('喵星图的参数和筛选示例独立工作，批量选择只影响当前筛选结果', async t => {
    const page = await visit(t, '/tools/meowstarmap/', { reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })
    await pick(page, 'field', 'lens')
    assert.match(await page.locator('#field-lens:visible').innerText(), /50 mm/)
    await page.locator('[name="ms-field"]:checked').focus()
    await page.keyboard.press('ArrowRight')
    assert.match(await page.locator('#field-light:visible').innerText(), /35%/)
    await pick(page, 'tour', 'selection')
    const album = page.locator('[data-sample-album]')
    await album.locator('[name="ms-favorites"]').check()
    assert.equal(await album.locator('[name="ms-photo"]:visible').count(), 2)
    await album.locator('[name="ms-top-rated"]').check()
    await album.locator('[data-select-all]').click()
    assert.equal(await album.locator('[data-count]').textContent(), '1')
    await album.locator('[name="ms-favorites"]').uncheck()
    assert.equal(await album.locator('[data-total]').textContent(), '2')
    assert.equal(await album.locator('[name="ms-photo"]:checked').count(), 1)
    await album.locator('[data-clear]').click()
    assert.equal(await album.locator('[data-count]').textContent(), '0')
    await pick(page, 'tour', 'camera')
    assert.ok(await page.locator('#field-light').isVisible())
    assert.equal(await page.locator('.ms-steps > label:has(.ms-selection) input').getAttribute('value'), 'camera')
  })

  test('喵星图选片、拼图、剪辑、足迹和年报随示例切换，外层分类保持选中', async t => {
    const page = await visit(t, '/en/tools/meowstarmap/', { viewport: { width: 320, height: 730 }, reducedMotion: 'reduce' })
    const choose = (name, value) => pick(page, name, value)
    const checkWidth = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await choose('score', '90')
    assert.match(await page.locator('[data-score-count]').innerText(), /1\s*\/\s*4/)
    await page.locator('[data-plugin="dedup"] summary').click()
    await choose('keep', '02')
    assert.ok(await page.locator('label:has([name="ms-keep"][value="02"]) .kept').isVisible())
    await choose('plugins', 'create')
    await choose('collage', 'stack')
    await choose('watermark', 'off')
    assert.ok(await page.locator('[data-watermark]').isHidden())
    await page.locator('[data-plugin="editor"] summary').click()
    for (const value of ['organize', 'edit', 'insights', 'revisit', 'studio']) {
      await choose('editor', value)
      assert.equal(await page.locator('[data-workspace]:visible').getAttribute('data-workspace'), value)
      await checkWidth()
    }
    await choose('editor-time', '7')
    assert.ok(await page.locator('[data-editor-timeline] [data-time="7"]').isVisible())
    assert.ok(await page.locator('[name="ms-plugins"][value="create"]').isChecked())
    await choose('plugins', 'recap')
    await choose('location', 'breezy')
    assert.match(await page.locator('[data-place]:visible').innerText(), /07:40/)
    await page.locator('[data-plugin="yearbook"] summary').click()
    await choose('report', 'year')
    assert.equal(await page.locator('[data-trend="year"]:visible .bars i').count(), 12)
    await choose('report', 'cover')
    assert.ok(await page.locator('[data-cover]').isVisible())
    await checkWidth()
  })

  test('喵星图动效分组、模拟卸载的数据去向与安装回滚说明', async t => {
    const page = await visit(t, '/tools/meowstarmap/', { viewport: { width: 768, height: 1024 }, reducedMotion: 'reduce' })
    await page.locator('[data-appearance-demo]').click()
    assert.ok(await page.locator('[name="ms-sample"]').isChecked())
    await page.locator('[name="ms-motion-group"][value="loading"]').uncheck()
    await pick(page, 'motion', 'off')
    await pick(page, 'motion', 'auto')
    assert.equal(await page.locator('[name="ms-motion-group"]:checked').count(), 4)
    await pick(page, 'installer', 'failure')
    assert.ok(await page.locator('[data-screenshot="install-failure"]').isVisible())
    await page.locator('[data-maintenance="migration"] summary').click()
    assert.equal(await page.locator('[data-removal-result] .kept:visible').count(), 3)
    await page.locator('[name="ms-clear-user-data"]').check()
    assert.equal(await page.locator('[data-removal-result] .kept:visible').count(), 1)
    assert.equal(await page.locator('[data-removal-result] .removed:visible').count(), 2)
    await page.locator('[data-maintenance="updates"] summary').click()
    await pick(page, 'update-stage', 'fail')
    assert.ok(await page.locator('#ms-update-stage-fail').isVisible())
  })

  test('喵星图画廊用键盘切换，查看原图后恢复焦点和滚动位置', async t => {
    const page = await visit(t, '/tools/meowstarmap/', {
      reducedMotion: 'reduce', viewport: { width: 1440, height: 900 }
    })
    const gallery = page.locator('.ms-gallery')
    await gallery.locator('input:checked').focus()
    // Native radio groups in WebKit stop at the last choice.
    for (const [key, view] of [['Right', 'grid'], ['Right', 'list'], ['Right', 'timeline'],
      ['Left', 'list'], ['Left', 'grid'], ['Left', 'gallery']]) {
      await page.keyboard.press('Arrow' + key)
      assert.equal(await gallery.locator('input:checked').inputValue(), view)
      assert.equal(await gallery.locator('[data-screenshot]:visible').getAttribute('data-screenshot'), view)
      // 刚显示的懒加载图片可能还未选定 srcset，此时调用 decode() 会提前失败。
      await page.waitForFunction(view =>
        document.querySelector(`.ms-gallery [data-screenshot="${view}"] img`)?.complete, view)
      await gallery.locator('[data-screenshot]:visible img').evaluate(img => img.decode())
    }
    const shot = gallery.locator('[data-screenshot]:visible')
    const viewer = page.locator('#ms-viewer')
    // WebKit can skip links in its default Tab sequence. Focus the native
    // link explicitly and test keyboard activation and focus restoration.
    await shot.focus()
    const scroll = await page.evaluate(() => scrollY)
    await page.keyboard.press('Enter')
    await viewer.locator('img').waitFor()
    assert.equal(await viewer.locator('img').evaluate(img => img.naturalWidth), 1440)
    assert.ok(await viewer.locator('[data-close]').evaluate(el => el === document.activeElement))
    await viewer.locator('[data-zoom]').click()
    assert.ok(await viewer.locator('.ms-viewport').evaluate(el => el.scrollHeight > el.clientHeight))
    await page.keyboard.press('Escape')
    await viewer.waitFor({ state: 'hidden' })
    assert.ok(await shot.evaluate(el => el === document.activeElement))
    assert.equal(await page.evaluate(() => scrollY), scroll)
    await page.locator('#overview [data-screenshot="camera"]').click()
    await viewer.locator('img[src$="camera.webp"]').waitFor()
    assert.equal(await viewer.locator('img').count(), 1)
    assert.equal(await viewer.locator('[data-zoom]').getAttribute('aria-pressed'), 'false')
    await viewer.locator('[data-close]').click()
    await viewer.waitFor({ state: 'hidden' })
  })

  test('喵星图窄屏触控可以逐步查看流程、切换外观和按来源了解插件', async t => {
    const page = await visit(t, '/en/tools/meowstarmap/', {
      viewport: { width: 320, height: 680 }, hasTouch: true, colorScheme: 'dark', reducedMotion: 'reduce'
    })
    const choose = (name, value) => page.locator('label:has(input[name="ms-' + name + '"][value="' + value + '"])').tap()
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await fits()
    for (const step of ['import', 'gallery', 'selection', 'camera', 'plugins']) {
      await choose('tour', step)
      const preview = page.locator('#overview [data-screenshot]:visible')
      assert.equal(await preview.getAttribute('data-screenshot'), step)
      await preview.scrollIntoViewIfNeeded()
      await preview.locator('img').evaluate(img => img.decode())
      await fits()
    }
    await page.locator('#overview .ms-file-notes summary').first().tap()
    const output = page.locator('#overview fieldset strong:visible')
    assert.equal(await output.innerText(), 'Scenery_20261216_Flowers.jpg')
    await choose('filename', 'name')
    await page.locator('[name="ms-duplicate"]').tap()
    assert.equal(await output.innerText(), 'Flowers (1).jpg')
    await fits()
    const glass = page.locator('.ms-appearance .glass')
    const color = () => glass.evaluate(el => getComputedStyle(el).backgroundColor)
    const light = await color()
    await choose('theme', 'night')
    const night = await color()
    assert.notEqual(light, night)
    await choose('finish', 'soft')
    const soft = await color()
    assert.notEqual(soft, night)
    await choose('finish', 'real')
    assert.notEqual(await color(), soft)
    await page.locator('#features summary').tap()
    assert.equal(await page.locator('#features [data-screenshot]:visible').count(), 2)
    for (const preview of await page.locator('#features [data-screenshot] img').all()) {
      await preview.scrollIntoViewIfNeeded()
      await preview.evaluate(img => img.decode())
    }
    for (const [group, id] of [['create', 'editor'], ['recap', 'yearbook'], ['share', 'sync'], ['system', 'doctor'], ['pick', 'dedup']]) {
      await choose('plugins', group)
      const plugin = page.locator('[data-plugin="' + id + '"]')
      await plugin.locator('summary').tap()
      await plugin.locator('.sources').waitFor()
      assert.equal(await page.locator('[data-plugin][open]:visible').count(), 1)
      if (id === 'editor') assert.match(await plugin.innerText(), /200 MB.*3\.0\.0/)
      if (id === 'sync') assert.match(await plugin.locator('.sources a').getAttribute('href'), /nikkisync-plugin/)
      await fits()
    }
  })

  test('喵星图英文专题在预览大图失败后可以重新打开，权限说明可用键盘切换', async t => {
    const page = await visit(t, '/en/posts/meowstarmap-3-0/', {
      viewport: { width: 390, height: 844 }, reducedMotion: 'reduce'
    })
    const photo = page.locator('.prose [data-screenshot="camera"]')
    await photo.scrollIntoViewIfNeeded()
    // Wait for the now lower, lazy-loaded screenshot to select and load its srcset candidate.
    await page.waitForFunction(() => document.querySelector('.prose [data-screenshot="camera"] img')?.naturalWidth > 0)
    await photo.locator('img').evaluate(img => img.decode())
    const viewer = page.locator('#ms-viewer')
    await page.route('**/projects/meowstarmap/camera.webp', route =>
      route.fulfill({ status: 404, body: '' }), { times: 1 })
    await photo.click()
    await viewer.getByRole('status').waitFor()
    assert.ok(await viewer.locator('[data-zoom]').isDisabled())
    await page.keyboard.press('Escape')
    await viewer.waitFor({ state: 'hidden' })
    await photo.click()
    await viewer.locator('img').waitFor()
    assert.equal(await viewer.locator('img').evaluate(img => img.naturalWidth), 1440)
    assert.ok(await viewer.locator('[data-zoom]').isEnabled())
    assert.equal(await viewer.locator('[role="status"]').isVisible(), false)
    await viewer.locator('[data-close]').click()
    const ref = page.locator('[data-reference="permissions"]')
    await ref.locator('input:checked').focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await ref.locator('.scope:visible b').innerText(), 'library.write')
    assert.ok(await ref.locator('input:checked').evaluate(el => el.clientHeight >= 40 && getComputedStyle(el).outlineStyle !== 'none'))
    await ref.locator('.scope:visible a').click()
    await ref.locator('[id="api-library.write"]').waitFor()
  })

  test('喵星图禁用脚本仍可浏览、打开原图、展开技术细节及查阅全部插槽和权限', async t => {
    const page = await visit(t, '/tools/meowstarmap/', {
      viewport: { width: 390, height: 844 }, javaScriptEnabled: false, reducedMotion: 'reduce'
    })
    await page.locator('.ms-gallery label').last().click()
    assert.equal(await page.locator('.ms-gallery a:visible').getAttribute('href'), '/projects/meowstarmap/timeline.webp')
    await pick(page, 'field', 'pose')
    assert.ok(await page.locator('#field-pose').isVisible())
    await pick(page, 'score', '70')
    assert.match(await page.locator('[data-score-count]').innerText(), /3\s*\/\s*4/)
    await page.locator('#guides a').click()
    await page.waitForURL('**/posts/meowstarmap-3-0/')
    await pick(page, 'decoder', 'archive')
    assert.ok(await page.locator('[data-decoder-case="archive"]').isVisible())
    await pick(page, 'staging', 'failed')
    assert.ok(await page.locator('[data-stage-case="failed"]').isVisible())
    for (const [kind, count] of [['slots', 7], ['permissions', 13]]) {
      const ref = page.locator('[data-reference="' + kind + '"]')
      assert.equal(await ref.locator('label').count(), count)
      for (const item of await ref.locator('label').all()) {
        await item.click()
        const id = await item.getAttribute('data-entry')
        assert.equal(await ref.locator('.scope:visible b').innerText(), id)
      }
      await ref.locator('summary').click()
      assert.equal(await ref.locator('tbody tr:visible').count(), count)
    }
    await page.locator('.prose summary').filter({ hasText: '作者签名' }).click()
    await page.locator('[data-flow="lifecycle"]').waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  })
}
