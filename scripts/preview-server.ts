import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, relative } from 'node:path'
import { createDemo } from './demo'
import { createMediaDemo } from './synthetic-av'

// QA-only server: plaintext fixtures and credentials never enter a Vite artifact.
export async function previewServer(directory: string, base: string, media = false) {
  const fixture = media ? await createMediaDemo(8) : await createDemo({ birthday: true })
  const root = resolve(directory)
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
  }
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname
    if (!pathname.startsWith(base)) {
      response.writeHead(404).end()
      return
    }
    const path = pathname.slice(base.length) || 'index.html'
    response.setHeader('Cache-Control', 'no-store')
    if (path === 'content/archive.json') {
      response.setHeader('Content-Type', 'application/json')
      response.end(JSON.stringify(fixture.envelope))
      return
    }
    const asset = fixture.assets.get(path.replace(/^content\//, ''))
    if (path.startsWith('content/') && asset) {
      response.setHeader('Content-Type', 'application/octet-stream')
      response.end(asset)
      return
    }
    const file = resolve(root, path)
    if (relative(root, file).startsWith('..')) {
      response.writeHead(404).end()
      return
    }
    try {
      const body = await readFile(file)
      response.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
      response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Preview server failed')
  return {
    url: `http://127.0.0.1:${address.port}${base}`,
    fixture,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
        server.closeAllConnections()
      }),
  }
}
