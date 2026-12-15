import { test, expect } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createMediaDemo } from '../../scripts/synthetic-av'
import { buildLocalPreview } from '../../scripts/local-preview-build'
import { startLocalPreview } from '../../scripts/local-preview-server'
let directory: string, preview: Awaited<ReturnType<typeof startLocalPreview>>
test.beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'gratitude-synthetic-preview-ui-'))
  const fixture = await createMediaDemo(4)
  await mkdir(join(directory, 'content'))
  await writeFile(join(directory, 'content/archive.json'), JSON.stringify(fixture.envelope))
  for (const [file, bytes] of fixture.assets)
    await writeFile(join(directory, 'content', file), bytes)
  await buildLocalPreview(join(directory, 'app'))
  preview = await startLocalPreview({
    appDirectory: join(directory, 'app'),
    publicationDirectory: join(directory, 'content'),
    password: fixture.password,
  })
})
test.afterAll(async () => {
  await preview?.close()
  if (directory) await rm(directory, { recursive: true, force: true })
})
test('local preview opens both letters without a password field, keeps media cleanup and can reopen after closing', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(preview.url)
  await expect(
    page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }),
  ).toBeVisible()
  await expect(page.getByLabel('Your passphrase', { exact: true })).toHaveCount(0)
  await expect(page.locator('.letter-picker img, .letter-picker .keepsake-scene')).toHaveCount(0)
  await expect(page.locator('.letter-choice')).toHaveCount(2)
  await page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }).click()
  await expect(page.locator('#birthday-title')).toBeVisible()
  await expect
    .poll(() => page.locator('audio').evaluate((e) => (e as HTMLAudioElement).readyState))
    .toBeGreaterThan(0)
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
  await expect(page.locator('#thanks')).toBeVisible()
  await expect(page.locator('.canvas-photo')).toHaveCount(4)
  await page.getByRole('button', { name: 'putar video: Synthetic video' }).click()
  await expect
    .poll(() => page.locator('video').evaluate((e) => (e as HTMLVideoElement).paused))
    .toBe(false)
  await page.getByRole('button', { name: 'Close this place', exact: true }).click()
  await expect(page.locator('audio,video')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'buka preview', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'buka preview', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }),
  ).toBeVisible()
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
  expect(errors).toEqual([])
})
test('a delayed preview credential response cannot reopen a hidden page', async ({ page }) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/__preview/session', async (route) => {
    await held
    try {
      await route.continue()
    } catch {
      /* the page can already be closed */
    }
  })
  await page.goto(preview.url)
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')))
  release()
  await expect(page.getByRole('button', { name: 'buka preview', exact: true })).toBeEnabled()
  await expect(
    page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }),
  ).toHaveCount(0)
})
