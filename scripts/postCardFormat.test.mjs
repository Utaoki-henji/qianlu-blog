import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatWordCount,
  postLabel,
  postWordCount,
  readingMinutes
} from '../src/lib/format.ts'

test('postWordCount 中文按非空白字符数统计并忽略代码块与 Markdown 标记', () => {
  assert.equal(postWordCount('# 标题\n\n正文内容', 'zh'), 6)
  assert.equal(postWordCount('前\n```js\nconst x = 1\n```\n后', 'zh'), 2)
  assert.equal(postWordCount('## 标题\n\n**加粗** 文本', 'zh'), 6)
  assert.equal(postWordCount('', 'zh'), 0)
  assert.equal(postWordCount(undefined, 'zh'), 0)
})

test('postWordCount 英文按空白分词后的词数统计', () => {
  assert.equal(postWordCount('Hello **world** 你好', 'en'), 3)
  assert.equal(postWordCount('One two three\n\nfour', 'en'), 4)
  assert.equal(postWordCount('```ts\nconst hidden = 1\n```\nvisible words', 'en'), 2)
  assert.equal(postWordCount('   ', 'en'), 0)
})

test('formatWordCount 不足 1000 显示原数，1000 以上缩写为 2.4k 形式', () => {
  assert.equal(formatWordCount(0), '0')
  assert.equal(formatWordCount(-12), '0')
  assert.equal(formatWordCount(Number.NaN), '0')
  assert.equal(formatWordCount(999), '999')
  assert.equal(formatWordCount(1000), '1k')
  assert.equal(formatWordCount(2400), '2.4k')
  assert.equal(formatWordCount(5200), '5.2k')
  assert.equal(formatWordCount(12000), '12k')
  assert.equal(formatWordCount(123456), '123k')
})

test('readingMinutes 保持原有估算口径', () => {
  assert.equal(readingMinutes('字'.repeat(400), 'zh'), 1)
  assert.equal(readingMinutes('字'.repeat(2000), 'zh'), 5)
  assert.equal(readingMinutes(Array.from({ length: 400 }, () => 'word').join(' '), 'en'), 2)
  assert.equal(readingMinutes('', 'zh'), 1)
})

test('文章卡片字数与阅读时长文案按语言配置生成', () => {
  assert.equal(postLabel('zh', 'wordCount', { count: '2.4k' }), '2.4k 字')
  assert.equal(postLabel('en', 'wordCount', { count: '2.4k' }), '2.4k words')
  assert.equal(postLabel('zh', 'readingTimeShort', { minutes: 13 }), '13 分钟')
  assert.equal(postLabel('en', 'readingTimeShort', { minutes: 13 }), '13 min read')
})
