import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { TOOLS } from '../src/data/tools.ts'
import { displayVersion } from '../src/data/toolChanges.ts'

test('卡片和下载按钮选最新正式版，没有发行包时展示源码状态', () => {
  const versions = TOOLS.map(tool => {
    const { version, status } = displayVersion(tool.changes)
    return [tool.slug, version, status]
  })
  assert.deepEqual(versions, [
    ['meowstarmap', '3.0.0', 'stable'],
    ['flashgaze', '0.3.0', 'stable'],
    ['nikki-doctor', '0.11.0', 'stable']
  ])
})

test('双语技能包安装步骤与当前正式版一致，独立命令另列', () => {
  for (const [slug, tag, files] of [
    ['flashgaze', 'skill-v0.3.0', ['flashgaze-0.3.0.zip']],
    ['nikki-doctor', 'v0.11.0', ['infinity-nikki-doctor-0.11.0.zip', 'infinity-nikki-doctor-0.11.0-marketplace.zip']]
  ]) {
    const tool = TOOLS.find(item => item.slug === slug)
    assert.equal(displayVersion(tool.changes).url, `${tool.repoUrl}/releases/tag/${tag}`)
    for (const { quickStart, links } of Object.values(tool.content)) {
      const setup = quickStart.filter(step => !step.standalone).map(step => step.code).join('\n')
      for (const file of files) assert.ok(setup.includes(file), file)
      assert.ok(links.some(link => link.href.startsWith(`${tool.repoUrl}/blob/${tag}/`)))
      const commands = quickStart.filter(step => step.standalone).map(step => step.code).join('\n')
      if (slug === 'flashgaze') {
        assert.match(setup, /python -I scripts\/fg\.py --check/)
        assert.doesNotMatch(setup, /pip install|flashgaze score/)
        assert.match(commands, /python -m pip install -e \./)
        assert.match(commands, /flashgaze score .*--no-vlm --json --output report\.json/)
      } else {
        assert.match(commands, /run_diagnosis\.py --symptom app_hang/)
      }
    }
  }
})

test('更新日志按时间倒序，来源属于同一仓库，开发版不使用虚构发布日期', () => {
  for (const tool of TOOLS) {
    const versions = new Set()
    let previous
    for (const change of tool.changes) {
      assert.ok(!versions.has(change.version))
      versions.add(change.version)
      assert.ok(change.summary.zh.trim() && change.summary.en.trim())
      assert.ok(change.url.startsWith(tool.repoUrl + '/'))
      if (change.status === 'development') {
        assert.equal(change.date, undefined)
        assert.equal(previous, undefined)
      } else {
        assert.equal(new Date(change.date).toISOString().slice(0, 10), change.date)
        if (previous) assert.ok(previous >= change.date)
        previous = change.date
      }
      if (change.status === 'stable') {
        assert.ok(change.url.startsWith(tool.repoUrl + '/releases/tag/'))
      }
    }
    assert.ok(existsSync(new URL('../public' + tool.cover, import.meta.url)))
  }
})
