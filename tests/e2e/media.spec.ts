import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createDemo } from '../../scripts/demo'
import { createMediaDemo } from '../../scripts/synthetic-av'
let fixture: Awaited<ReturnType<typeof createDemo>>
test.beforeAll(async () => {
  fixture = await createMediaDemo()
})
test.beforeEach(async ({ page }) => {
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: fixture.envelope }))
  await page.route('**/content/*.bin', (route) =>
    route.fulfill({
      body: fixture.assets.get(new URL(route.request().url()).pathname.split('/').at(-1)!)!,
    }),
  )
})
test('letters select their own music; video takes audio focus and all URLs are released on back and lock', async ({
  page,
}) => {
  await page.goto('./')
  expect(await page.locator('audio,video').count()).toBe(0)
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  expect(await page.locator('audio,video').count()).toBe(0)
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
  await expect(page.locator('.letter-music')).toContainText('Synthetic gratitude tone')
  const audio = page.locator('audio')
  await expect
    .poll(() => audio.evaluate((e) => (e as HTMLAudioElement).readyState))
    .toBeGreaterThan(0)
  if (await audio.evaluate((e) => (e as HTMLAudioElement).paused))
    await page.getByRole('button', { name: 'putar musik', exact: true }).click()
  await expect.poll(() => audio.evaluate((e) => (e as HTMLAudioElement).paused)).toBe(false)
  await page.getByRole('button', { name: 'putar video: Synthetic video' }).click()
  await expect
    .poll(() => page.locator('video').evaluate((e) => (e as HTMLVideoElement).paused))
    .toBe(false)
  await expect.poll(() => audio.evaluate((e) => (e as HTMLAudioElement).paused)).toBe(true)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  const urls = await page
    .locator('audio,video')
    .evaluateAll((elements) => elements.map((e) => (e as HTMLMediaElement).src))
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  expect(await page.locator('audio,video').count()).toBe(0)
  for (const url of urls)
    expect(
      await page.evaluate(async (u) => {
        try {
          await fetch(u)
          return false
        } catch {
          return true
        }
      }, url),
    ).toBe(true)
  await page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }).click()
  await expect(page.locator('.letter-music')).toContainText('Synthetic birthday tone')
  await expect.poll(() => audio.getAttribute('src')).toMatch(/^blob:/)
  const birthdayUrl = (await audio.getAttribute('src'))!
  await page.getByRole('button', { name: 'Close this place', exact: true }).click()
  expect(await page.locator('audio,video').count()).toBe(0)
  expect(
    await page.evaluate(async (u) => {
      try {
        await fetch(u)
        return false
      } catch {
        return true
      }
    }, birthdayUrl),
  ).toBe(true)
})

test('blocked autoplay offers a working explicit play button', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLMediaElement.prototype.play
    let first = true
    HTMLMediaElement.prototype.play = function () {
      if (first) {
        first = false
        return Promise.reject(new DOMException('Synthetic blocked autoplay', 'NotAllowedError'))
      }
      return original.call(this)
    }
  })
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }).click()
  const play = page.getByRole('button', { name: 'putar musik', exact: true })
  await expect(page.locator('audio')).toHaveAttribute('src', /^blob:/)
  await expect(play).toBeEnabled()
  await play.click()
  await expect
    .poll(() => page.locator('audio').evaluate((e) => (e as HTMLAudioElement).paused))
    .toBe(false)
})

test('a soundtrack finishing decryption after return cannot revive the closed player', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window as unknown as { mediaCreated: string[]; mediaRevoked: string[] }
    state.mediaCreated = []
    state.mediaRevoked = []
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (value) => {
      const url = create(value)
      if (value instanceof Blob && value.type.startsWith('audio/')) state.mediaCreated.push(url)
      return url
    }
    URL.revokeObjectURL = (url) => {
      state.mediaRevoked.push(url)
      revoke(url)
    }
  })
  const track = fixture.archive.soundtracks!.find((track) => track.letter === 'birthday')!
  let resume!: () => void, requested!: () => void
  const pending = new Promise<void>((resolve) => {
    resume = resolve
  })
  const request = new Promise<void>((resolve) => {
    requested = resolve
  })
  await page.route(`**/content/${track.file}`, async (route) => {
    requested()
    await pending
    await route.fulfill({ body: fixture.assets.get(track.file)! })
  })
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }).click()
  await request
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  resume()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const state = window as unknown as { mediaCreated: string[]; mediaRevoked: string[] }
        return (
          state.mediaCreated.length === 1 &&
          state.mediaCreated.every((url) => state.mediaRevoked.includes(url))
        )
      }),
    )
    .toBe(true)
  await expect(page.locator('audio')).toHaveCount(0)
})
