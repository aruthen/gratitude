import { mkdir, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer, type ViteDevServer } from 'vite'
import { expect, it } from 'vitest'

it('never serves ignored private authoring files through development URLs', async () => {
  const name = `synthetic-${crypto.randomUUID()}.txt`
  const directory = resolve('.private')
  const file = resolve(directory, name)
  const marker = 'Synthetic private authoring marker'
  await mkdir(directory, { recursive: true })
  await writeFile(file, marker, { flag: 'wx', mode: 0o600 })
  let server: ViteDevServer | undefined
  try {
    server = await createServer({ logLevel: 'silent', server: { host: '127.0.0.1', port: 0 } })
    await server.listen()
    const address = server.httpServer!.address()
    if (!address || typeof address === 'string') throw new Error('No local test address')
    for (const path of [
      `.private/${name}`,
      `@fs${file}`,
      `.private/${name}?raw`,
      `@fs${file}?raw`,
    ]) {
      const response = await fetch(`http://127.0.0.1:${address.port}/${path}`)
      expect(response.status).toBe(403)
      expect(await response.text()).not.toContain(marker)
    }
  } finally {
    await server?.close()
    await rm(file)
  }
}, 15_000)
