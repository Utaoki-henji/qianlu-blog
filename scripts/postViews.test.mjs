import test from 'node:test'
import assert from 'node:assert/strict'
import {
  composeLocalizedPosts,
  indexTranslationOverrides,
  localizePost,
  selectPublishedPosts,
  translationOverrideKey
} from '../src/lib/posts/postViews.ts'

const source = {
  translationKey: 'hello',
  lang: 'zh',
  title: '你好',
  description: '摘要',
  body: '# 你好',
  category: '分类',
  tags: ['标签'],
  cover: '/cover.webp',
  pubDate: '2026-01-01T00:00:00.000Z',
  updatedDate: '2026-01-02T00:00:00.000Z'
}

const englishOverride = {
  ...source,
  lang: 'en',
  title: 'Hello',
  description: 'Summary',
  body: '# Hello',
  category: 'Category',
  tags: ['Tag'],
  cover: '/en-cover.webp',
  pubDate: '2026-02-02T00:00:00.000Z',
  updatedDate: '2026-02-03T00:00:00.000Z'
}

test('喵星图专题只在后台已发布且本地中文修订更晚时使用本地正文', () => {
  const remote = { ...source, translationKey: 'meowstarmap-3-0' }
  const current = { ...remote, updatedDate: '2026-01-03T00:00:00Z', pubDate: '2025-12-01', body: '新版图解' }
  const other = { ...current, translationKey: source.translationKey }
  const local = [other, { ...current, lang: 'en', body: 'English' }, current]
  const select = posts => selectPublishedPosts(local, posts, 'zh')
  assert.deepEqual(select([source, remote]), [
    source, { ...current, pubDate: remote.pubDate }
  ])
  assert.deepEqual(select([]), [], '不恢复已下架文章')
  for (const updatedDate of ['2026-01-03T08:00:00+08:00', '2026-01-04', 'bad-date']) {
    const newer = { ...remote, updatedDate }
    assert.deepEqual(select([newer]), [newer])
  }
  assert.deepEqual(selectPublishedPosts([], [remote], 'zh'), [remote])
  assert.equal(select([{ ...remote, updatedDate: null }])[0].body, current.body)
  assert.equal(remote.body, source.body)
})

test('没有译文覆盖时，其它语言回退中文源字段并保留源发布日期', () => {
  const views = composeLocalizedPosts([source], {
    langs: ['zh', 'en', 'ja'],
    defaultLang: 'zh',
    overrides: new Map()
  })
  assert.deepEqual(
    views.map((view) => view.lang),
    ['zh', 'en', 'ja']
  )
  assert.deepEqual(views[0], source)
  for (const view of views.slice(1)) {
    assert.equal(view.title, source.title)
    assert.equal(view.description, source.description)
    assert.equal(view.body, source.body)
    assert.equal(view.category, source.category)
    assert.deepEqual(view.tags, source.tags)
    assert.equal(view.cover, source.cover)
    assert.equal(view.pubDate, source.pubDate)
    assert.equal(view.updatedDate, source.updatedDate)
  }
})

test('本地译文覆盖 title/description/body/category/tags/cover，日期沿用中文源', () => {
  const overrides = indexTranslationOverrides([source, englishOverride], 'zh')
  assert.deepEqual([...overrides.keys()], ['hello:en'])
  assert.equal(translationOverrideKey('hello', 'en'), 'hello:en')

  const views = composeLocalizedPosts([source], {
    langs: ['zh', 'en'],
    defaultLang: 'zh',
    overrides
  })
  const en = views.find((view) => view.lang === 'en')
  assert.ok(en)
  assert.equal(en.title, 'Hello')
  assert.equal(en.description, 'Summary')
  assert.equal(en.body, '# Hello')
  assert.equal(en.category, 'Category')
  assert.deepEqual(en.tags, ['Tag'])
  assert.equal(en.cover, '/en-cover.webp')
  assert.equal(en.pubDate, source.pubDate)
  assert.equal(en.updatedDate, source.updatedDate)

  assert.deepEqual(views.find((view) => view.lang === 'zh'), source)
})

test('只覆盖已有译文的目标语言，未覆盖语言继续回退中文', () => {
  const japaneseOverride = {
    ...source,
    lang: 'ja',
    title: 'こんにちは',
    description: '概要',
    body: '# こんにちは',
    category: 'カテゴリ',
    tags: ['タグ'],
    cover: null
  }
  const overrides = indexTranslationOverrides([source, englishOverride, japaneseOverride], 'zh')
  const views = composeLocalizedPosts([source], {
    langs: ['zh', 'en', 'ja', 'fr'],
    defaultLang: 'zh',
    overrides
  })
  const byLang = Object.fromEntries(views.map((view) => [view.lang, view]))
  assert.equal(byLang.en.title, 'Hello')
  assert.equal(byLang.ja.title, 'こんにちは')
  assert.equal(byLang.ja.cover, source.cover)
  assert.equal(byLang.fr.title, source.title)
  assert.deepEqual(byLang.fr.tags, source.tags)
})

test('保持源文章顺序与语言顺序，且单篇本地化不修改输入', () => {
  const second = { ...source, translationKey: 'second', title: '第二篇' }
  const views = composeLocalizedPosts([source, second], {
    langs: ['zh', 'en'],
    defaultLang: 'zh',
    overrides: new Map()
  })
  assert.deepEqual(
    views.map((view) => `${view.translationKey}:${view.lang}`),
    ['hello:zh', 'hello:en', 'second:zh', 'second:en']
  )
  assert.equal(source.lang, 'zh')

  const single = localizePost(source, 'zh', 'zh', new Map())
  assert.deepEqual(single, source)
})
