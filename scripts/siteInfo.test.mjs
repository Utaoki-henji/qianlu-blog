import test from 'node:test'
import assert from 'node:assert/strict'
import { runningDays } from '../src/lib/siteInfo.ts'
import { SITE } from '../src/data/site.ts'

test('建站日期常量与按上海日历日计算的已运行天数（含建站当天）', () => {
  assert.equal(SITE.startedAt, '2026-10-20')
  // 2026-10-20 到 2026-12-26：11 + 30 + 26 = 67 天间隔，含当天共 68 天
  assert.equal(runningDays('2026-10-20', new Date('2026-12-26T04:00:00.000Z')), 68)
  assert.equal(runningDays(SITE.startedAt, new Date('2026-12-26T04:00:00.000Z')), 68)
})

test('建站当天返回 1，未来日期也按 1 计', () => {
  assert.equal(runningDays('2026-10-20', new Date('2026-10-19T16:00:00.000Z')), 1) // 上海 10-20 00:00
  assert.equal(runningDays('2026-10-20', new Date('2026-10-20T00:00:00.000Z')), 1) // 上海 10-20 08:00
  assert.equal(runningDays('2026-10-20', new Date('2026-10-20T15:59:59.000Z')), 1) // 上海 10-20 23:59:59
  assert.equal(runningDays('2026-10-20', new Date('2026-10-19T00:00:00.000Z')), 1)
  assert.equal(runningDays('2026-10-20', new Date('2026-10-21T00:00:00.000Z')), 2)
})

test('按 Asia/Shanghai 日历日切分，不受 UTC 与服务器本地时刻影响', () => {
  const start = '2026-12-25'
  // UTC 15:59:59 仍是上海 12-25 23:59:59 -> 当天
  assert.equal(runningDays(start, new Date('2026-12-25T15:59:59.999Z')), 1)
  // UTC 16:00:00 是上海 12-26 00:00:00 -> 次日
  assert.equal(runningDays(start, new Date('2026-12-25T16:00:00.000Z')), 2)
  // 同一上海日历日内不同时刻结果一致
  assert.equal(runningDays(start, new Date('2026-12-25T16:00:00.000Z')), 2)
  assert.equal(runningDays(start, new Date('2026-12-26T15:59:59.000Z')), 2)
  assert.equal(runningDays(start, new Date('2026-12-26T16:00:00.000Z')), 3)
})

test('跨月、跨年与闰年计算正确', () => {
  assert.equal(runningDays('2026-01-31', new Date('2026-03-01T00:00:00.000Z')), 30) // 2 月 28 天
  assert.equal(runningDays('2025-12-31', new Date('2026-01-01T00:00:00.000Z')), 2)
  assert.equal(runningDays('2025-12-31', new Date('2025-12-31T15:59:59.000Z')), 1)
  assert.equal(runningDays('2025-12-31', new Date('2025-12-31T16:00:00.000Z')), 2)
  assert.equal(runningDays('2024-02-28', new Date('2024-03-01T00:00:00.000Z')), 3) // 闰年 2 月 29 天
  assert.equal(runningDays('2024-02-28', new Date('2025-02-28T04:00:00.000Z')), 367)
})

test('非法日期格式抛出错误', () => {
  assert.throws(() => runningDays('2026/10/20', new Date('2026-12-26T04:00:00.000Z')))
  assert.throws(() => runningDays('2026-13-01', new Date('2026-12-26T04:00:00.000Z')))
  assert.throws(() => runningDays('2026-10-20', new Date('not-a-date')))
})
