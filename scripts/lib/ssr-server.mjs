import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = resolve(fileURLToPath(new URL('../..', import.meta.url)))

export function getFreePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolvePort(port))
    })
  })
}

export function stopSsrServer(child) {
  if (!child || child.exitCode !== null) return Promise.resolve()
  return new Promise((resolveStop) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      resolveStop()
    }, 3000)
    child.once('exit', () => {
      clearTimeout(timer)
      resolveStop()
    })
    child.kill()
  })
}

export async function startSsrServer({
  env = {},
  entry = join(root, 'dist', 'server', 'entry.mjs'),
  startupTimeoutMs = 30_000
} = {}) {
  const port = await getFreePort()
  const child = spawn(process.execPath, [entry], {
    cwd: root,
    env: {
      ...process.env,
      ASTRO_TELEMETRY_DISABLED: '1',
      ASTRO_NODE_LOGGING: 'disabled',
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: String(port),
      ...env
    },
    stdio: ['ignore', 'pipe', 'pipe']
  })

  let output = ''
  child.stdout.on('data', (chunk) => {
    output += chunk.toString()
  })
  child.stderr.on('data', (chunk) => {
    output += chunk.toString()
  })

  const baseUrl = `http://127.0.0.1:${port}`
  const startedAt = Date.now()

  while (Date.now() - startedAt < startupTimeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`SSR server 启动失败（退出码 ${child.exitCode}）：\n${output.slice(-3000)}`)
    }
    try {
      const res = await fetch(`${baseUrl}/`, { redirect: 'manual' })
      await res.arrayBuffer()
      return {
        baseUrl,
        port,
        output: () => output,
        stop: () => stopSsrServer(child)
      }
    } catch {
      await new Promise((resolveWait) => setTimeout(resolveWait, 150))
    }
  }

  await stopSsrServer(child)
  throw new Error(`SSR server 超时未就绪：\n${output.slice(-3000)}`)
}

export async function fetchPage(baseUrl, path, init) {
  const res = await fetch(`${baseUrl}${path}`, { redirect: 'manual', ...init })
  const text = await res.text()
  return { status: res.status, headers: res.headers, text }
}
