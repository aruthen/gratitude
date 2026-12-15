import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:http'
import { expect, it } from 'vitest'
import { createDemo } from '../scripts/demo'
import { decryptArchive } from '../shared/crypto'
import { startLocalPreview } from '../scripts/local-preview-server'

it('serves an isolated authenticated preview only on loopback with no source or foreign-origin access', async () => {
  const root = await mkdtemp(join(tmpdir(), 'gratitude-synthetic-preview-'))
  const app = join(root, 'app'),
    publication = join(root, 'content')
  const fixture = await createDemo()
  await mkdir(join(app, 'assets'), { recursive: true })
  await mkdir(publication)
  await writeFile(join(app, 'index.html'), '<html><body>Synthetic preview shell</body></html>')
  await writeFile(join(app, 'assets', 'app.js'), '/* synthetic bundle */')
  await writeFile(join(root, 'private.json'), 'Synthetic private source')
  await writeFile(join(publication, 'archive.json'), JSON.stringify(fixture.envelope))
  for (const [file, bytes] of fixture.assets) await writeFile(join(publication, file), bytes)
  let preview: Awaited<ReturnType<typeof startLocalPreview>> | undefined
  try {
    preview = await startLocalPreview({
      appDirectory: app,
      publicationDirectory: publication,
      password: fixture.password,
    })
    expect(new URL(preview.url).hostname).toBe('127.0.0.1')
    const response = await fetch(new URL('__preview/session', preview.url))
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
    const session = (await response.json()) as { password: string }
    const envelope = await (await fetch(new URL('content/archive.json', preview.url))).json()
    expect((await decryptArchive(envelope, session.password)).archive.photos).toHaveLength(6)
    for (const path of [
      'private.json',
      '.private/content.json',
      '@fs/etc/passwd',
      '__demo/session',
      'content/../../private.json',
      'assets/../private.json',
    ]) {
      const result = await fetch(new URL(path, preview.url))
      expect(result.status).toBe(404)
      expect(await result.text()).not.toContain('Synthetic private source')
    }
    expect(
      (
        await fetch(new URL('__preview/session', preview.url), {
          headers: { Origin: 'https://example.com' },
        })
      ).status,
    ).toBe(403)
    expect(
      (
        await fetch(new URL('__preview/session', preview.url), {
          headers: { 'Sec-Fetch-Site': 'cross-site' },
        })
      ).status,
    ).toBe(403)
    expect((await fetch(preview.url, { method: 'POST' })).status).toBe(405)
    const hostStatus = await new Promise<number | undefined>((resolve, reject) => {
      const req = request(preview!.url, { headers: { Host: 'other.example' } }, (res) => {
        res.resume()
        resolve(res.statusCode)
      })
      req.on('error', reject)
      req.end()
    })
    expect(hostStatus).toBe(403)
    const closeUrl = preview.url
    await preview.close()
    preview = undefined
    await expect(fetch(closeUrl)).rejects.toThrow()
  } finally {
    await preview?.close()
    await rm(root, { recursive: true, force: true })
  }
})
