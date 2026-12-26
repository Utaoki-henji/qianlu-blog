import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildHighlightedSnippet,
  buildSearchIndex,
  DEFAULT_SEARCH_WEIGHTS,
  highlightSegments,
  markdownToPlainText,
  searchPosts,
  tokenizeQuery
} from '../src/lib/search.ts'

function item(overrides = {}) {
  return {
    lang: 'zh',
    title: '默认标题',
    description: '默认摘要',
    category: '随笔',
    tags: [],
    url: '/posts/default/',
    bodyText: '默认正文',
    ...overrides
  }
}

test('markdownToPlainText 去除 Markdown/HTML 标记并保留可读文字', () => {
  const md = [
    '## 标题',
    '',
    '> 引用 **加粗** 与 [链接文字](https://example.com) 和 ![图片说明](https://example.com/a.png)',
    '',
    '- 列表项',
    '',
    '```js',
    'const hidden = 1',
    '```',
    '',
    '行内 `code` 与 <span>HTML</span>，以及 <script>alert(1)</script> 内容。'
  ].join('\n')
  const text = markdownToPlainText(md)
  assert.ok(text.includes('标题'))
  assert.ok(text.includes('引用 加粗 与 链接文字 和'))
  assert.ok(text.includes('列表项'))
  assert.ok(text.includes('行内 code 与 HTML'))
  assert.ok(!text.includes('hidden'))
  assert.ok(!text.includes('https://example.com'))
  assert.ok(!text.includes('图片说明'))
  assert.ok(!text.includes('alert(1)'))
  assert.ok(!text.includes('##'))
  assert.ok(!text.includes('**'))
  assert.ok(!/\s{2,}/.test(text))
  assert.equal(markdownToPlainText(''), '')
})

test('buildSearchIndex 生成中英文 URL 与截断正文，不修改输入', () => {
  const posts = [
    {
      slug: 'hello',
      lang: 'zh',
      title: '你好',
      description: '中文摘要',
      category: '随笔',
      tags: ['测试', '中文'],
      body: '# 你好\n\n这是 **正文** 内容'
    },
    {
      slug: 'hello',
      lang: 'en',
      title: 'Hello',
      description: 'English summary',
      category: 'Notes',
      tags: ['test'],
      body: 'This is the body text'
    }
  ]
  const snapshot = JSON.stringify(posts)
  const items = buildSearchIndex(posts)
  assert.equal(JSON.stringify(posts), snapshot)
  assert.equal(items.length, 2)
  assert.deepEqual(items[0], {
    lang: 'zh',
    title: '你好',
    description: '中文摘要',
    category: '随笔',
    tags: ['测试', '中文'],
    url: '/posts/hello/',
    bodyText: '你好 这是 正文 内容'
  })
  assert.equal(items[1].url, '/en/posts/hello/')
  assert.ok(Array.isArray(items[0].tags))
  assert.notEqual(items[0].tags, posts[0].tags)

  const truncated = buildSearchIndex([{ ...posts[0], body: '字'.repeat(50) }], {
    bodyMaxLength: 10
  })
  assert.equal(truncated[0].bodyText.length, 10)
})

test('tokenizeQuery 空格分词、大小写不敏感、去重并保留中文词组', () => {
  assert.deepEqual(tokenizeQuery('  React   架构 '), ['react', '架构'])
  assert.deepEqual(tokenizeQuery('React react REACT'), ['react'])
  assert.deepEqual(tokenizeQuery('喵星图'), ['喵星图'])
  assert.deepEqual(tokenizeQuery('   '), [])
})

test('searchPosts 中文子串、英文大小写与多词 AND 匹配', () => {
  const items = [
    item({ title: '喵星图 3.0 发布', description: '关于喵星图的全新版本' }),
    item({
      title: 'React 19 架构解析',
      description: '前端框架',
      bodyText: 'React 19 带来全新架构与编译器',
      tags: ['React', '前端'],
      url: '/posts/react/'
    }),
    item({ title: 'Vue 笔记', description: '只有 Vue' })
  ]

  const chinese = searchPosts(items, '喵星图')
  assert.equal(chinese.length, 1)
  assert.equal(chinese[0].title, '喵星图 3.0 发布')
  assert.ok(chinese[0].snippet.some((segment) => segment.highlight && segment.text === '喵星图'))

  const english = searchPosts(items, 'REACT')
  assert.equal(english.length, 1)
  assert.equal(english[0].url, '/posts/react/')

  const multi = searchPosts(items, 'react 架构')
  assert.equal(multi.length, 1)
  assert.equal(multi[0].title, 'React 19 架构解析')

  assert.equal(searchPosts(items, 'react 不存在的词').length, 0)
  assert.equal(searchPosts(items, '不存在的词').length, 0)
  assert.equal(searchPosts(items, '   ').length, 0)
})

test('searchPosts 按标题/标签/分类/摘要/正文加权排序', () => {
  const items = [
    item({ title: 'body only', bodyText: 'alpha' }),
    item({ title: 'description', description: 'alpha' }),
    item({ title: 'category', category: 'alpha' }),
    item({ title: 'tags', tags: ['alpha'] }),
    item({ title: 'alpha title' })
  ]
  const results = searchPosts(items, 'alpha')
  assert.deepEqual(
    results.map((result) => result.title),
    ['alpha title', 'tags', 'category', 'description', 'body only']
  )
  assert.equal(results[0].score, DEFAULT_SEARCH_WEIGHTS.title)
  assert.equal(results[1].score, DEFAULT_SEARCH_WEIGHTS.tags)
  assert.equal(results[2].score, DEFAULT_SEARCH_WEIGHTS.category)
  assert.equal(results[3].score, DEFAULT_SEARCH_WEIGHTS.description)
  assert.equal(results[4].score, DEFAULT_SEARCH_WEIGHTS.bodyText)

  const limited = searchPosts(items, 'alpha', { limit: 2 })
  assert.equal(limited.length, 2)
  assert.equal(limited[0].title, 'alpha title')
})

test('highlightSegments 与 buildHighlightedSnippet 高亮命中并截取上下文', () => {
  assert.deepEqual(highlightSegments('Hello React world', ['react']), [
    { text: 'Hello ', highlight: false },
    { text: 'React', highlight: true },
    { text: ' world', highlight: false }
  ])
  assert.deepEqual(highlightSegments('无命中', ['react']), [
    { text: '无命中', highlight: false }
  ])
  assert.deepEqual(highlightSegments('', ['react']), [])
  assert.deepEqual(highlightSegments('C++ 与 C++20', ['c++']), [
    { text: 'C++', highlight: true },
    { text: ' 与 ', highlight: false },
    { text: 'C++', highlight: true },
    { text: '20', highlight: false }
  ])

  const longSource = `${'前'.repeat(200)}关键词${'后'.repeat(200)}`
  const segments = buildHighlightedSnippet(longSource, ['关键词'], 60)
  const joined = segments.map((segment) => segment.text).join('')
  assert.ok(joined.startsWith('…'))
  assert.ok(joined.endsWith('…'))
  assert.ok(joined.includes('关键词'))
  assert.ok(joined.length <= 62)
  assert.ok(segments.some((segment) => segment.highlight && segment.text === '关键词'))

  const short = buildHighlightedSnippet('  简短   摘要  ', ['摘要'], 100)
  assert.deepEqual(short, [
    { text: '简短 ', highlight: false },
    { text: '摘要', highlight: true }
  ])
  assert.equal(short.map((segment) => segment.text).join(''), '简短 摘要')

  assert.deepEqual(buildHighlightedSnippet('', ['a']), [])
})

test('searchPosts 摘要来源优先命中摘要，其次命中正文', () => {
  const items = [
    item({
      title: '带摘要命中',
      description: '这里有 React 的描述',
      bodyText: '正文没有关键词',
      url: '/posts/desc/'
    }),
    item({
      title: '只在正文命中',
      description: '摘要没有关键词',
      bodyText: '正文包含 React 的内容',
      url: '/posts/body/'
    })
  ]
  const results = searchPosts(items, 'react')
  assert.equal(results.length, 2)
  const descResult = results.find((result) => result.url === '/posts/desc/')
  const bodyResult = results.find((result) => result.url === '/posts/body/')
  assert.ok(descResult.snippet.some((segment) => segment.highlight && segment.text === 'React'))
  assert.ok(bodyResult.snippet.some((segment) => segment.highlight && segment.text === 'React'))
})
