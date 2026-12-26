import { defineMiddleware } from 'astro:middleware';

const STATIC_PREFIXES = ['/_astro', '/projects'];
const STATIC_ENDPOINTS = new Set([
  '/favicon.ico',
  '/favicon.svg',
  '/robots.txt',
  '/rss.xml',
  '/en/rss.xml',
  '/llms.txt',
  '/sitemap-index.xml',
  '/sitemap-0.xml'
]);

function isStaticOrEndpoint(pathname: string): boolean {
  if (STATIC_ENDPOINTS.has(pathname)) return true;
  if (STATIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return true;
  }
  const lastSegment = pathname.slice(pathname.lastIndexOf('/') + 1);
  return lastSegment.includes('.');
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;

  // 页面 URL 统一尾斜杠：无尾斜杠的页面路径 301 到规范 URL；静态资源与端点不重定向
  if (!isStaticOrEndpoint(pathname) && !pathname.endsWith('/')) {
    return context.redirect(`${pathname}/${search}`, 301);
  }

  const response = await next();

  // Node standalone 的静态文件处理器直接返回 _astro / projects 等文件，不经过本中间件；
  // 这里只处理 SSR 响应，HTML 设置为必须重新验证。
  if (isStaticOrEndpoint(pathname)) return response;

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.toLowerCase().includes('text/html')) {
    response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  }
  return response;
});
