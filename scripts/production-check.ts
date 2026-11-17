import { execFileSync } from 'node:child_process'
import { chromium, firefox, webkit, expect } from '@playwright/test'
import { mkdir, readdir, readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { auditDirectory } from './audit'
import { previewServer } from './preview-server'

await mkdir('reports', { recursive: true })
for (const base of ['/', '/gratitude/']) {
  const directory = `.preview/${base === '/' ? 'root' : 'project'}`
  execFileSync(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'build', '--base', base, '--outDir', directory],
    { stdio: 'pipe' },
  )
  expect(await auditDirectory(directory)).toEqual([])
  const assets = join(directory, 'assets')
  const scripts = (await readdir(assets)).filter((name) => name.endsWith('.js'))
  const bytes = (
    await Promise.all(
      scripts.map(async (name) => gzipSync(await readFile(join(assets, name))).length),
    )
  ).reduce((a, b) => a + b, 0)
  expect(bytes).toBeLessThan(150 * 1024)
  const server = await previewServer(directory, base)
  try {
    for (const engine of [chromium, firefox, webkit]) {
      const browser = await engine.launch()
      try {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
          reducedMotion: 'reduce',
        })
        const errors: string[] = []
        const external: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('request', (request) => {
          if (
            !request.url().startsWith(new URL(server.url).origin) &&
            !request.url().startsWith('blob:')
          )
            external.push(request.url())
        })
        await page.goto(server.url)
        await expect(page.getByRole('heading', { name: 'For your eyes only.' })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Open sample archive' })).toHaveCount(0)
        const demoRoute = await page.request.get(new URL('__demo/session', server.url).href)
        expect(demoRoute.status()).toBe(404)
        await page.getByLabel('Your passphrase', { exact: true }).fill(server.fixture.password)
        await page.getByRole('button', { name: 'Open this little place' }).click()
        await expect(page.locator('#thanks')).toBeVisible()
        await page.getByRole('link', { name: '02 Our little moments' }).click()
        await expect(
          page.getByRole('img', { name: /Synthetic geometric illustration 1/ }),
        ).toBeVisible()
        await page.getByRole('link', { name: '05 My wishes for you' }).click()
        await page.locator('summary').first().click()
        await expect(page.locator('details').first()).toHaveAttribute('open', '')
        await page.getByRole('button', { name: 'Close this place' }).click()
        await expect(page.getByLabel('Your passphrase', { exact: true })).toBeFocused()
        expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
        expect(errors).toEqual([])
        expect(external).toEqual([])
        console.log(
          `PASS ${engine.name()} production ${base}: unlock, media, letters, lock, CSP, no external requests; all JS ${bytes} bytes gzip`,
        )
      } finally {
        await browser.close()
      }
    }
  } finally {
    await server.close()
  }
}
