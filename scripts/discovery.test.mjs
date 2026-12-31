import test from 'node:test'
import assert from 'node:assert/strict'
import { composeLocalizedPosts, selectBundledPosts } from '../src/lib/posts/postViews.ts'
import { relatedPosts } from '../src/lib/posts/related.ts'

const post = (slug, category, tags, day = 1, lang = 'zh') => ({
  slug, category, tags, lang, pubDate: new Date(Date.UTC(2026, 0, day))
})

test('后台成功返回时只补充未被覆盖的随站中文文章，译文和普通本地稿不单独发布', () => {
  const first = { translationKey: 'first', lang: 'zh', bundled: true }
  const second = { translationKey: 'second', lang: 'zh', bundled: true }
  const local = [first, second, { ...first, translationKey: 'en-only', lang: 'en' },
    { translationKey: 'local-only', lang: 'zh' }]
  assert.deepEqual(selectBundledPosts(local, [], 'zh'), [first, second])
  assert.deepEqual(selectBundledPosts(local, [{ translationKey: 'first' }], 'zh'), [second])
  assert.deepEqual(selectBundledPosts(local, [first, second], 'zh'), [])
})

test('计算机科普根据中文源归类，英文译文和缺译文章共用同一入口', () => {
  const source = {translationKey: 'test', title: '源文章', lang: 'zh', category: '计算机科普', tags: []}
  const entries = composeLocalizedPosts([source, {...source, translationKey: 'no-en'}], {
    langs: ['zh', 'en'], defaultLang: 'zh',
    overrides: new Map([['test:en', {...source, lang:'en', title:'Translated', category:'Computers'}]])
  })
  assert.deepEqual(entries.map(({title, category}) => [title, category]), [
    ['源文章', '计算机科普'], ['Translated', 'Computer Guides'],
    ['源文章', '计算机科普'], ['源文章', 'Computer Guides']
  ])
})

test('相关阅读按同分类、共同标签数量和日期排序，限制三条，去掉自身、跨语言、重复和无关文章', () => {
  const current = post('current','摄影',['光影','构图','构图'])
  const entries = [
    current, post('other','其他',[],9), post('en','摄影',['光影','构图'],9,'en'),
    post('similar','摄影',[],4), post('older','摄影',[],2),
    post('similar','摄影',[],4), post('best','摄影',['构图','光影'],1),
    post('other-tag','工具',['构图','光影'],5), post('one','摄影',['光影','光影'],5)
  ]
  assert.deepEqual(relatedPosts(current, entries).map(p => p.slug), ['best','one','similar'])
  assert.deepEqual(relatedPosts(current, entries.slice(0,3)), [])
  assert.equal(relatedPosts(current, [entries[7]])[0].slug, 'other-tag')
})

test('英文页按中文源匹配标签，推荐当前语言的文章，不漏掉缺译内容', () => {
  const current = post('a','Photography',['Light'],1,'en')
  const candidate = post('b','摄影',['光影'],2,'en')
  const all = [current, candidate, post('a','摄影',['光影']), post('b','摄影',['光影'])]
  assert.deepEqual(relatedPosts(current, all), [candidate])
})
