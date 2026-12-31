import { createServer } from 'node:http'
import { once } from 'node:events'
import { startSsrServer } from '../lib/ssr-server.mjs'

// Use only local resources. The narrow synthetic frame also exercises mixed aspect ratios.
function photo(id, src, width, height, categories) {
  const make = url => ({ src: url, pixelWidth: width, sources: [] })
  return {
    id, width, height, categories, title: id + ' · 城市光影',
    shooting: id === 'city' ? { camera: 'Camera', iso: 125 } : undefined,
    sizes: { '2k': make(src), '4k': make(src + '?large=' + id) }
  }
}
const items = [
  photo('city', '/bg/night.webp', 2000, 1499, ['night']),
  photo('afternoon', '/bg/day.webp', 800, 1200, ['portrait']),
  photo('lights', '/projects/flashgaze-cover.webp', 1600, 901, ['night', 'portrait']),
  photo('last', '/projects/nikki-cover.webp', 1600, 899, ['other'])
]

export async function galleryFixture() {
  const server = createServer((req, res) => {
    res.setHeader('content-type', 'application/json')
    if (req.url === '/api/site/posts') res.statusCode = 503 // 本地文章回退
    res.end(JSON.stringify({ items: req.url === '/api/site/photos' ? items : [] }))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const env = { ADMIN_API_BASE: 'http://127.0.0.1:' + server.address().port }
    const ssr = await startSsrServer({ env })
    return {
      baseUrl: ssr.baseUrl,
      async stop() { await ssr.stop(); server.close() }
    }
  } catch (error) {
    server.close()
    throw error
  }
}
