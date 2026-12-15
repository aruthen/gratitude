import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

type Options = {
  appDirectory: string
  publicationDirectory: string
  password: string
  port?: number
}
export async function startLocalPreview(options: Options) {
  const { appDirectory, publicationDirectory } = options
  let password = options.password
  let origin = ''
  const types: Record<string, string> = {
    js: 'text/javascript',
    css: 'text/css',
    woff: 'font/woff',
    woff2: 'font/woff2',
    svg: 'image/svg+xml',
  }
  const server = createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Referrer-Policy', 'no-referrer')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    response.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    )
    if (
      request.headers.host !== new URL(origin).host ||
      (request.headers.origin && request.headers.origin !== origin)
    ) {
      response.writeHead(403).end()
      return
    }
    if (request.method !== 'GET') {
      response.writeHead(405).end()
      return
    }
    try {
      const url = new URL(request.url ?? '/', origin)
      if (url.origin !== origin) {
        response.writeHead(403).end()
        return
      }
      const path = url.pathname
      if (
        (path === '/__preview/session' || path.startsWith('/content/')) &&
        request.headers['sec-fetch-site'] === 'cross-site'
      ) {
        response.writeHead(403).end()
        return
      }
      if (path === '/__preview/session') {
        response.setHeader('Content-Type', 'application/json')
        response.end(JSON.stringify({ password }))
        return
      }
      let file: string, type: string
      if (path === '/') {
        file = join(appDirectory, 'index.html')
        type = 'text/html'
      } else if (/^\/assets\/[a-zA-Z0-9._-]+\.(js|css|woff2?|svg)$/.test(path)) {
        file = join(appDirectory, path.slice(1))
        type = types[path.split('.').at(-1)!]!
      } else if (/^\/content\/(archive\.json|[a-f0-9]{32}\.bin)$/.test(path)) {
        file = join(publicationDirectory, path.slice('/content/'.length))
        type = path.endsWith('.json') ? 'application/json' : 'application/octet-stream'
      } else {
        response.writeHead(404).end()
        return
      }
      const bytes = await readFile(file)
      response.setHeader('Content-Type', type)
      response.end(bytes)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(options.port ?? 0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        reject(new Error('Local preview unavailable'))
        return
      }
      origin = `http://127.0.0.1:${address.port}`
      resolve()
    })
  })
  return {
    url: origin + '/',
    close: () =>
      new Promise<void>((resolve, reject) => {
        password = ''
        server.close((error) => (error ? reject(error) : resolve()))
        server.closeAllConnections()
      }),
  }
}
