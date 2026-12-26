/** 文章过期提醒阈值（天）与版权许可常量；纯函数便于单测 */
export const OUTDATED_THRESHOLD_DAYS = 180;

export const ARTICLE_LICENSE = {
  name: 'CC BY-NC-SA 4.0',
  url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/'
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export function getPostLastUpdated(post: { pubDate: Date; updatedDate?: Date }): Date {
  return post.updatedDate ?? post.pubDate;
}

/** 距最后更新的整天数；未来时间或非法日期按 0 处理 */
export function outdatedDays(lastUpdated: Date | string, now: Date | string = new Date()): number {
  const updated = toDate(lastUpdated);
  const current = toDate(now);
  if (Number.isNaN(updated.getTime()) || Number.isNaN(current.getTime())) return 0;
  return Math.max(0, Math.floor((current.getTime() - updated.getTime()) / DAY_MS));
}

/** 最后更新时间距今超过阈值天数（严格大于，恰好阈值当天不算过期） */
export function isPostOutdated(
  lastUpdated: Date | string,
  now: Date | string = new Date(),
  thresholdDays = OUTDATED_THRESHOLD_DAYS
): boolean {
  const updated = toDate(lastUpdated);
  const current = toDate(now);
  if (Number.isNaN(updated.getTime()) || Number.isNaN(current.getTime())) return false;
  return current.getTime() - updated.getTime() > thresholdDays * DAY_MS;
}
