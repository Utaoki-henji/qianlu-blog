/** 浏览器端（评论、访问计数）调用的管理后台公开接口地址；构建期可用 PUBLIC_ADMIN_API_BASE 覆盖 */
export const SITE_API_BASE = (import.meta.env.PUBLIC_ADMIN_API_BASE ?? 'http://127.0.0.1:8787').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${SITE_API_BASE}${path}`;
}
