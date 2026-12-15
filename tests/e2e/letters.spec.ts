import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createDemo } from '../../scripts/demo'
import { encryptArchive } from '../../shared/crypto'

let fixture: Awaited<ReturnType<typeof createDemo>>
test.beforeAll(async () => {
  fixture = await createDemo({ birthday: true, mixedRatios: true })
})
test.beforeEach(async ({ page }) => {
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: fixture.envelope }))
  await page.route('**/content/*.bin', (route) => {
    const asset = fixture.assets.get(new URL(route.request().url()).pathname.split('/').at(-1)!)
    return asset
      ? route.fulfill({ body: asset, contentType: 'application/octet-stream' })
      : route.fulfill({ status: 404 })
  })
})

test('public entrance is password-only and the chooser contains only letters after unlock', async ({
  page,
}) => {
  await page.goto('./#colors')
  await expect(page.locator('.keepsake-scene')).toHaveCount(0)
  await expect(page.locator('.letter-picker')).toHaveCount(0)
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(page.getByRole('heading', { name: 'ada surat buat kamu.' })).toBeFocused()
  await expect(page.locator('.letter-picker .keepsake-scene, .letter-picker img')).toHaveCount(0)
  await expect(page.locator('.letter-choice')).toHaveCount(2)
  await expect(page.locator('#thanks')).toHaveCount(0)
  await expect(page).not.toHaveURL(/#colors$/)
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect(page.locator('.keepsake-scene')).toHaveCount(0)
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeFocused()
})

test('both envelopes keep focus and privacy across returning, reading and restoring', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  const first = page.getByRole('button', {
    name: 'buka saat kamu pertama kali buka ini',
    exact: true,
  })
  const second = page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true })
  await expect(first).toBeVisible()
  await expect(second).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await second.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#birthday-title')).toBeFocused()
  await expect(page.locator('.birthday-letter')).toContainText('Synthetic birthday')
  await expect(page.locator('#thanks')).toHaveCount(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  await expect(second).toBeFocused()
  await expect(page.locator('.birthday-letter')).toHaveCount(0)
  await first.focus()
  await page.keyboard.press('Space')
  await expect(page.locator('#thanks')).toBeFocused()
  await expect(page.locator('#birthday-title')).toHaveCount(0)
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  await expect(first).toBeFocused()
  await page.reload()
  await expect(page.locator('.letter-picker')).toHaveCount(0)
  await expect(page.locator('.keepsake-scene')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})

test('a legacy archive offers gratitude only', async ({ page }) => {
  const archive = { ...fixture.archive }
  delete archive.birthday
  const legacy = await encryptArchive(archive, fixture.password)
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: legacy.envelope }))
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(
    page.getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }),
  ).toHaveCount(0)
})

test('a birthday-only portrait does not remove unfilled gratitude photograph slots', async ({
  page,
}) => {
  const archive = {
    ...fixture.archive,
    memories: fixture.archive.memories
      .filter((memory) => memory.collection !== 'film')
      .map((memory) => ({ ...memory, photoId: undefined })),
  }
  const encrypted = await encryptArchive(archive, fixture.password)
  await page.route('**/content/archive.json', (route) =>
    route.fulfill({ json: encrypted.envelope }),
  )
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
  await expect(page.locator('.polaroid-face .photo-placeholder')).toBeVisible()
  await expect(page.locator('.film-frame .photo-placeholder')).toHaveCount(3)
})

test('dragging or cancelling an envelope does not open it; returned portrait URLs are revoked', async ({
  page,
}) => {
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  const envelope = page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true })
  for (const cancelled of [false, true]) {
    await envelope.evaluate((element, cancel) => {
      element.dispatchEvent(
        new PointerEvent('pointerdown', { clientX: 20, clientY: 20, bubbles: true }),
      )
      element.dispatchEvent(
        new PointerEvent(cancel ? 'pointercancel' : 'pointermove', {
          clientX: 40,
          clientY: 20,
          bubbles: true,
        }),
      )
      element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
      element.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }))
    }, cancelled)
    await expect(page.locator('.letter-picker')).toBeVisible()
  }
  await envelope.click()
  const portrait = page.locator('.birthday-portrait img')
  await expect(portrait).toBeVisible()
  const url = (await portrait.getAttribute('src'))!
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  expect(
    await page.evaluate(async (value) => {
      try {
        await fetch(value)
        return false
      } catch {
        return true
      }
    }, url),
  ).toBe(true)
  await envelope.click()
  await expect(portrait).toBeVisible()
  const restoredUrl = (await portrait.getAttribute('src'))!
  expect(restoredUrl).not.toBe(url)
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
  await expect(page.locator('.birthday-letter')).toHaveCount(0)
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeVisible()
  expect(
    await page.evaluate(async (value) => {
      try {
        await fetch(value)
        return false
      } catch {
        return true
      }
    }, restoredUrl),
  ).toBe(true)
})

test('new private screens fit six widths and retain synthetic visual evidence', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Viewport matrix captured once in Chromium')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  for (const width of [320, 375, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.locator('.letter-picker img')).toHaveCount(0)
    await expect(page.locator('.letter-choice')).toHaveCount(2)
    if (width === 390 || width === 1440)
      await page.screenshot({ path: `reports/letter-picker-${width}.png`, fullPage: true })
    await page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true }).click()
    await expect(page.locator('.birthday-portrait img')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width === 390 || width === 1440)
      await page.screenshot({ path: `reports/birthday-${width}.png`, fullPage: true })
    await page.getByRole('button', { name: 'pilih surat lain' }).click()
  }
})

test('the chooser has two paper envelopes, no image requests, and spatial keyboard navigation', async ({
  page,
}) => {
  let imageRequests = 0
  page.on('request', (request) => {
    if (request.url().endsWith('.bin')) imageRequests++
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  const first = page.getByRole('button', {
    name: 'buka saat kamu pertama kali buka ini',
    exact: true,
  })
  const second = page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true })
  await expect(page.locator('.letter-picker img, .letter-picker .keepsake-scene')).toHaveCount(0)
  await expect(first.locator('.envelope-object')).toBeVisible()
  await expect(first).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(first).toHaveCSS('border-top-width', '0px')
  const left = (await first.boundingBox())!,
    right = (await second.boundingBox())!
  expect(right.x).toBeGreaterThan(left.x + left.width)
  expect(Math.abs(left.y - right.y)).toBeLessThan(60)
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(second).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(first).toBeFocused()
  expect(imageRequests).toBe(0)
  await page.keyboard.press('Enter')
  await expect(page.locator('#thanks')).toBeFocused()
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  await expect(first).toBeFocused()
})

test('envelope folds respond to focus and press without delaying readable content; reduced motion stays still', async ({
  page,
}) => {
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  const first = page.getByRole('button', {
    name: 'buka saat kamu pertama kali buka ini',
    exact: true,
  })
  const flap = first.locator('.envelope-flap')
  const before = await flap.evaluate((e) => getComputedStyle(e).transform)
  await first.focus()
  await expect(flap).not.toHaveCSS('transform', before)
  await expect(first.locator('.letter-choice-label')).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(flap).toHaveCSS('transform', 'none')
  await expect(first.locator('.envelope-object')).toHaveCSS('transform', 'none')
  await page.keyboard.press('Space')
  await expect(page.locator('#thanks')).toBeFocused()
})

test('native touch scrolls over an envelope without opening it and a fresh tap opens the letter', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Native touch dispatch uses Chromium CDP')
  await page.setViewportSize({ width: 390, height: 700 })
  const input = await page.context().newCDPSession(page)
  await input.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  const first = page.getByRole('button', {
    name: 'buka saat kamu pertama kali buka ini',
    exact: true,
  })
  await expect(first).toBeVisible()
  const box = (await first.boundingBox())!
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  const scroll = await page.evaluate(() => scrollY)
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  await expect(first).toHaveClass(/is-pressed/)
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: point.x, y: point.y - 120 }],
  })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(scroll)
  await expect(page.locator('.letter-picker')).toBeVisible()
  await expect(first).not.toHaveClass(/is-pressed/)
  // Finish the native scroll before computing the next touch target.
  await page.waitForTimeout(350)
  await first.scrollIntoViewIfNeeded()
  const target = (await first.boundingBox())!
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: target.x + target.width / 2, y: target.y + target.height / 2 }],
  })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.locator('#thanks')).toBeFocused()
  await input.detach()
})

test('open envelopes keep their size and leave all chooser text unobstructed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  const envelope = page.getByRole('button', {
    name: 'buka saat kamu pertama kali buka ini',
    exact: true,
  })
  for (const viewportWidth of [390, 630, 768, 1440]) {
    await page.setViewportSize({ width: viewportWidth, height: 1000 })
    await page.mouse.move(0, 0)
    const width = await envelope.evaluate((element) => element.clientWidth)
    await envelope.focus()
    const box = (await envelope.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await expect.poll(() => envelope.evaluate((element) => element.clientWidth)).toBe(width)
    // Wait for the finite fold transition before measuring its full extent.
    await page.waitForTimeout(350)
    const flap = (await envelope.locator('.envelope-flap').boundingBox())!
    const intro = (await page.locator('.letter-picker-copy h1').boundingBox())!
    expect(flap.y).toBeGreaterThan(intro.y + intro.height + 8)
    if (viewportWidth < 640) {
      const second = page.getByRole('button', { name: 'buka saat kamu ulang tahun', exact: true })
      await envelope.press('ArrowRight')
      await expect(second).toBeFocused()
      await expect
        .poll(() =>
          second.evaluate((element) => element.getBoundingClientRect().bottom - innerHeight),
        )
        .toBeLessThanOrEqual(1)
      await page.waitForTimeout(350)
      const secondFlap = (await second.locator('.envelope-flap').boundingBox())!
      const firstLabel = (await envelope.locator('.letter-choice-label').boundingBox())!
      expect(secondFlap.y).toBeGreaterThan(firstLabel.y + firstLabel.height + 8)
    }
  }
})

test('portrait and landscape photographs keep identical deck and film frames', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
  const frame = page.locator('.polaroid-face .private-image')
  await frame.scrollIntoViewIfNeeded()
  await expect(frame.locator('img')).toBeVisible()
  const size = await frame.evaluate((e) => [e.clientWidth, e.clientHeight])
  for (let i = 0; i < 3; i++) {
    await page.locator('.polaroid-face .deck-trigger').click()
    await expect(frame.locator('img')).toBeVisible()
    expect(await frame.evaluate((e) => [e.clientWidth, e.clientHeight])).toEqual(size)
    await expect(frame.locator('img')).toHaveCSS('object-fit', 'cover')
  }
  const film = page.locator('.film-exposure')
  const sizes = await film.evaluateAll((elements) =>
    elements.map((e) => [e.clientWidth, e.clientHeight]),
  )
  expect(sizes.length).toBe(3)
  for (const value of sizes) expect(value).toEqual(sizes[0])
})
