import test from 'node:test'
import assert from 'node:assert/strict'
import { buildQrPath, buildShareLinks } from '../src/lib/share.ts'

test('分享链接携带编码后的页面地址、标题、描述与图片', () => {
  const links = buildShareLinks({
    url: 'https://www.qianqianlulu.cn/posts/demo/?from=share',
    title: '标题 & 空格',
    description: '描述 #1',
    image: 'https://www.qianqianlulu.cn/cover.webp'
  })
  const url = encodeURIComponent('https://www.qianqianlulu.cn/posts/demo/?from=share')
  const title = encodeURIComponent('标题 & 空格')
  for (const [name, href] of Object.entries(links)) {
    assert.ok(href.startsWith('https://'), `${name} 应为 https 链接`)
    assert.ok(!href.includes(' '), `${name} 不应包含未编码空格`)
    assert.ok(href.includes(url), `${name} 应包含编码后的页面地址`)
    // Facebook sharer 只接收页面地址，标题由目标页 OG 标签提供
    if (name !== 'facebook') {
      assert.ok(href.includes(title), `${name} 应包含编码后的标题`)
    }
  }
  assert.ok(links.weibo.includes(encodeURIComponent('https://www.qianqianlulu.cn/cover.webp')))
  assert.ok(links.tieba.includes(encodeURIComponent('描述 #1')))
  assert.ok(links.qq.includes(encodeURIComponent('描述 #1')))
  assert.ok(links.qzone.includes(encodeURIComponent('描述 #1')))
})

test('未提供描述或图片时链接仍合法且不附带空参数', () => {
  const links = buildShareLinks({ url: 'https://example.com/', title: 'Hello' })
  assert.ok(!links.weibo.includes('&pic='))
  assert.ok(!links.qzone.includes('&pics='))
  assert.ok(links.telegram.includes(encodeURIComponent('Hello')))
})

test('二维码路径生成稳定且模块数为合法边长', () => {
  const first = buildQrPath('https://www.qianqianlulu.cn/')
  const second = buildQrPath('https://www.qianqianlulu.cn/')
  assert.equal(first.path, second.path)
  assert.ok(first.size >= 21 && first.size <= 177)
  assert.equal((first.size - 21) % 4, 0)
  assert.ok(first.path.startsWith('M'))
  assert.ok(first.path.endsWith('z'))
  // 不同内容生成不同二维码
  assert.notEqual(first.path, buildQrPath('https://www.qianqianlulu.cn/posts/').path)
})
