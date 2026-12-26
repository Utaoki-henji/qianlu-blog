const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

function parseDateOnly(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) throw new Error(`无效的建站日期格式：${value}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) throw new Error(`无效的建站日期：${value}`);
  return Date.UTC(year, month - 1, day);
}

/** Asia/Shanghai 日历日序号（固定 UTC+8，无夏令时），不依赖服务器本地时区 */
function shanghaiDayNumber(instantMs: number): number {
  return Math.floor((instantMs + SHANGHAI_OFFSET_MS) / DAY_MS);
}

/**
 * 已运行天数：从建站日期到当前日期按 Asia/Shanghai 日历日计算，包含建站当天。
 * 建站当天返回 1；未来日期也按 1 计。
 */
export function runningDays(startedAt: string, now: Date = new Date()): number {
  if (Number.isNaN(now.getTime())) throw new Error('无效的当前时间');
  const startDay = shanghaiDayNumber(parseDateOnly(startedAt));
  const today = shanghaiDayNumber(now.getTime());
  return Math.max(1, today - startDay + 1);
}
