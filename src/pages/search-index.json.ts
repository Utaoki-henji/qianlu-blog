import type { APIRoute } from 'astro';
import { getPosts } from '../lib/content';
import { buildSearchIndex } from '../lib/search';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=60'
};

export const GET: APIRoute = async () => {
  try {
    const posts = await getPosts();
    return new Response(JSON.stringify(buildSearchIndex(posts)), {
      status: 200,
      headers: JSON_HEADERS
    });
  } catch (err) {
    console.warn(`[search] 构建搜索索引失败，返回空索引：${(err as Error).message}`);
    return new Response('[]', { status: 200, headers: JSON_HEADERS });
  }
};
