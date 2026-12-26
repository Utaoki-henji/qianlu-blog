import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ARTICLE_LICENSE,
  OUTDATED_THRESHOLD_DAYS,
  getPostLastUpdated,
  isPostOutdated,
  outdatedDays
} from '../src/lib/article.ts'

test('文章过期阈值固定为 180 天且版权许可为 CC BY-NC-SA 4.0', () => {
  assert.equal(OUTDATED_THRESHOLD_DAYS, 180)
  assert.equal(ARTICLE_LICENSE.name, 'CC BY-NC-SA 4.0')
  assert.equal(ARTICLE_LICENSE.url, 'https://creativecommons.org/licenses/by-nc-sa/4.0/')
})

test('getPostLastUpdated 优先使用 updatedDate，否则回退 pubDate', () => {
  const pubDate = new Date('2026-01-01T00:00:00Z')
  const updatedDate = new Date('2026-03-01T00:00:00Z')
  assert.equal(getPostLastUpdated({ pubDate }).getTime(), pubDate.getTime())
  assert.equal(getPostLastUpdated({ pubDate, updatedDate }).getTime(), updatedDate.getTime())
})

test('outdatedDays 按整天计算且未来/非法日期按 0 处理', () => {
  assert.equal(outdatedDays('2026-07-01T00:00:00Z', '2026-07-01T00:00:00Z'), 0)
  assert.equal(outdatedDays('2026-06-30T23:59:59Z', '2026-07-01T00:00:00Z'), 0)
  assert.equal(outdatedDays('2026-06-30T00:00:00Z', '2026-07-01T00:00:00Z'), 1)
  assert.equal(outdatedDays('2026-07-01T00:00:00Z', '2026-06-01T00:00:00Z'), 0)
  assert.equal(outdatedDays('not-a-date', '2026-07-01T00:00:00Z'), 0)
  assert.equal(outdatedDays(new Date('2026-07-01T00:00:00Z'), new Date('2027-07-01T00:00:00Z')), 365)
})

test('isPostOutdated 仅在超过 180 天阈值时返回 true', () => {
  const lastUpdated = '2026-01-01T00:00:00Z'
  // 2026-06-30 恰好 180 天：仍不过期
  assert.equal(isPostOutdated(lastUpdated, '2026-06-30T00:00:00Z'), false)
  assert.equal(isPostOutdated(lastUpdated, '2026-06-30T00:00:00.001Z'), true)
  assert.equal(isPostOutdated(lastUpdated, '2026-07-15T00:00:00Z'), true)
  assert.equal(isPostOutdated(lastUpdated, '2026-01-01T00:00:00Z'), false)
  assert.equal(isPostOutdated(lastUpdated, '2025-12-01T00:00:00Z'), false)
  assert.equal(isPostOutdated(new Date(lastUpdated), '2026-07-15T00:00:00Z'), true)
})

test('isPostOutdated 支持自定义阈值且非法日期不过期', () => {
  const lastUpdated = '2026-01-01T00:00:00Z'
  assert.equal(isPostOutdated(lastUpdated, '2026-01-11T00:00:00Z', 10), false)
  assert.equal(isPostOutdated(lastUpdated, '2026-01-11T00:00:00.001Z', 10), true)
  assert.equal(isPostOutdated('not-a-date', '2026-07-15T00:00:00Z'), false)
})
