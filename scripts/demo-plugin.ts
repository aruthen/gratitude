import type { Plugin } from 'vite'
import { createDemo } from './demo.ts'

export function demoPlugin(): Plugin {
  return {
    name: 'local-synthetic-preview',
    configureServer(server) {
      const demo = createDemo({ birthday: true })
      server.middlewares.use(async (request, response, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost').pathname
        const base = server.config.base
        const path = url.startsWith(base) ? url.slice(base.length) : url.replace(/^\//, '')
        if (path !== '__demo/session' && !path.startsWith('content/')) return next()
        // Real encrypted publications always take priority over synthetic content.
        const { existsSync } = await import('node:fs')
        if (path.startsWith('content/') && existsSync('public/content/archive.json')) return next()
        if (path === '__demo/session' && existsSync('public/content/archive.json')) {
          response.statusCode = 409
          response.end()
          return
        }
        try {
          const fixture = await demo
          response.setHeader('Cache-Control', 'no-store')
          if (path === '__demo/session') {
            response.setHeader('Content-Type', 'application/json')
            response.end(JSON.stringify({ password: fixture.password }))
            return
          }
          if (path === 'content/archive.json') {
            response.setHeader('Content-Type', 'application/json')
            response.end(JSON.stringify(fixture.envelope))
            return
          }
          const asset = fixture.assets.get(path.slice('content/'.length))
          if (!asset) {
            response.statusCode = 404
            response.end()
            return
          }
          response.setHeader('Content-Type', 'application/octet-stream')
          response.end(asset)
        } catch {
          response.statusCode = 500
          response.end('Sample unavailable')
        }
      })
    },
  }
}
