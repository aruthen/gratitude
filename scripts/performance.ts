import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import lighthouse from 'lighthouse'
import { previewServer } from './preview-server'

execFileSync(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'build', '--outDir', '.preview/performance'],
  { stdio: 'pipe' },
)
const server = await previewServer('.preview/performance', '/')
await mkdir('reports', { recursive: true })
const browser = await chromium.launch({ args: ['--remote-debugging-port=9223'] })
try {
  const locked = await lighthouse(server.url, {
    port: 9223,
    output: 'json',
    onlyCategories: ['performance', 'accessibility', 'best-practices'],
    logLevel: 'error',
  })
  if (!locked) throw new Error('No Lighthouse results')
  await writeFile('reports/lighthouse-locked.json', JSON.stringify(locked.lhr, null, 2))
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(server.url)
  const begin = performance.now()
  await page.getByLabel('Your passphrase', { exact: true }).fill(server.fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await page.getByRole('heading', { name: 'ada surat buat kamu.' }).waitFor()
  const unlockMs = Math.round(performance.now() - begin)
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
  await page.locator('#thanks').waitFor()
  await page.getByRole('link', { name: '02 Our little moments' }).click()
  await page.getByRole('img', { name: /Synthetic geometric illustration 1/ }).waitFor()
  // Lighthouse snapshot audits the current document without navigating away (which locks it).
  const puppeteer = await import('puppeteer-core')
  const connection = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9223' })
  try {
    const pages = await connection.pages()
    const target = pages.find((p) => p.url().startsWith(server.url) && p.url().includes('#moments'))
    if (!target) throw new Error('Unlocked page unavailable')
    const { startFlow } = await import('lighthouse')
    const flow = await startFlow(target, {
      name: 'Unlocked synthetic archive',
    })
    await flow.startTimespan({ name: 'Unlocked gallery interaction' })
    await target.click('.polaroid-face .deck-trigger')
    await target.waitForSelector('.private-image img')
    await flow.endTimespan()
    await flow.snapshot({ name: 'Unlocked memory gallery' })
    const result = await flow.createFlowResult()
    await writeFile('reports/lighthouse-unlocked.json', JSON.stringify(result, null, 2))
    console.log(
      'Unlocked snapshot',
      JSON.stringify(
        Object.fromEntries(
          Object.entries(result.steps.at(-1)!.lhr.categories)
            .filter(([key]) => ['accessibility', 'best-practices'].includes(key))
            .map(([key, value]) => [key, value.score]),
        ),
      ),
    )
  } finally {
    await connection.disconnect()
  }
  const metrics = Object.fromEntries(
    Object.entries(locked.lhr.categories).map(([key, value]) => [key, value.score]),
  )
  console.log(
    JSON.stringify({
      locked: metrics,
      syntheticUnlockMs: unlockMs,
      conditions: 'Local Chromium mobile Lighthouse emulation; not a physical phone.',
    }),
  )
} finally {
  await browser.close()
  await server.close()
}
