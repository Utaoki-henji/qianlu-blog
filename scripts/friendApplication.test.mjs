import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AVATAR_PATTERN,
  HTTP_URL_PATTERN,
  validateFriendApplication
} from '../src/lib/friendApplication.ts'

const base = { name: '示例站点', url: 'https://example.com/', description: '', avatar: '' }

test('必填项：站点名称与站点地址不能为空或仅空白', () => {
  assert.equal(validateFriendApplication({ ...base, name: '' }), 'invalid')
  assert.equal(validateFriendApplication({ ...base, name: '   ' }), 'invalid')
  assert.equal(validateFriendApplication({ ...base, url: '' }), 'invalid')
  assert.equal(validateFriendApplication({ ...base, url: '   ' }), 'invalid')
  assert.equal(validateFriendApplication(base), null)
})

test('站点地址使用与后端一致的 http(s) 且不含空白校验', () => {
  assert.equal(validateFriendApplication({ ...base, url: 'ftp://example.com/' }), 'urlInvalid')
  assert.equal(validateFriendApplication({ ...base, url: 'example.com' }), 'urlInvalid')
  assert.equal(validateFriendApplication({ ...base, url: 'https://example.com/a b' }), 'urlInvalid')
  assert.equal(validateFriendApplication({ ...base, url: 'https://example.com/a\tb' }), 'urlInvalid')
  assert.equal(validateFriendApplication({ ...base, url: 'https://example.com/ok' }), null)
  assert.equal(validateFriendApplication({ ...base, url: 'HTTP://Example.COM' }), null)
  assert.equal(validateFriendApplication({ ...base, url: '  https://example.com/  ' }), null)
  assert.equal(HTTP_URL_PATTERN.source, '^https?:\\/\\/\\S+$')
})

test('头像接受 http(s) 或站内绝对路径且不含空白，拒绝协议相对与其它协议', () => {
  assert.equal(validateFriendApplication({ ...base, avatar: '/avatar.png' }), null)
  assert.equal(validateFriendApplication({ ...base, avatar: '/a/b.webp' }), null)
  assert.equal(validateFriendApplication({ ...base, avatar: 'https://cdn.example.com/a.png' }), null)
  assert.equal(validateFriendApplication({ ...base, avatar: ' /avatar.png ' }), null)
  assert.equal(validateFriendApplication({ ...base, avatar: '/avatar 1.png' }), 'avatarInvalid')
  assert.equal(validateFriendApplication({ ...base, avatar: '/\tavatar.png' }), 'avatarInvalid')
  assert.equal(validateFriendApplication({ ...base, avatar: '//cdn.example.com/a.png' }), 'avatarInvalid')
  assert.equal(validateFriendApplication({ ...base, avatar: 'ftp://example.com/a.png' }), 'avatarInvalid')
  assert.equal(validateFriendApplication({ ...base, avatar: 'https://example.com/a b.png' }), 'avatarInvalid')
  assert.equal(AVATAR_PATTERN.source, '^(?:https?:\\/\\/\\S+|\\/(?!\\/)[^\\s]*)$')
})
