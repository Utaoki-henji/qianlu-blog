import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const distDir = join(root, 'dist')
const srcDir = join(root, 'src')
const removedEndpoint = '/api/site/settings'
const textExtensions = new Set(['.html', '.js', '.mjs', '.css', '.xml', '.txt', '.json', '.svg', '.map', '.ts', '.astro', '.md'])

function read(relativePath) {
  return readFileSync(join(root, relativePath), 'utf8')
}

function decodeHtml(text) {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function listTextFiles(dir) {
  const files = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const stats = statSync(full)
    if (stats.isDirectory()) {
      files.push(...listTextFiles(full))
    } else if (textExtensions.has(name.slice(name.lastIndexOf('.'))) || name.endsWith('.astro')) {
      files.push(full)
    }
  }
  return files
}

const zhHome = decodeHtml(read('dist/index.html'))
assert.ok(
  zhHome.includes('在搭配师的世界里，顺手把计算机调教明白'),
  '中文首页应包含 i18n 默认标语'
)

const enHome = decodeHtml(read('dist/en/index.html'))
assert.ok(
  enHome.includes("In a stylist's world, getting computers to behave along the way"),
  '英文首页应包含 i18n 默认标语'
)

const bannedSources = [
  ...listTextFiles(distDir).map((file) => ({ label: relative(root, file), file })),
  ...listTextFiles(srcDir).map((file) => ({ label: relative(root, file), file }))
]
for (const { label, file } of bannedSources) {
  assert.ok(
    !readFileSync(file, 'utf8').includes(removedEndpoint),
    `${label} 不应再引用已移除的 ${removedEndpoint}`
  )
}

const contentSource = read('src/lib/content.ts')
assert.ok(!/\bgetSettings\b/.test(contentSource), 'src/lib/content.ts 不应再包含 getSettings')
assert.ok(!/\bSiteSettings\b/.test(contentSource), 'src/lib/content.ts 不应再包含 SiteSettings')
for (const file of listTextFiles(srcDir)) {
  assert.ok(
    !readFileSync(file, 'utf8').includes('getSettings'),
    `${relative(root, file)} 不应再引用 getSettings`
  )
}

console.log('[acceptance] 通过：中英文默认标语已写入首页，站点设置接口与相关死代码已移除')
