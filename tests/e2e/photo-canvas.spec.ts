import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createDemo } from '../../scripts/demo'
import { decryptArchive, decryptAsset, encryptArchive, encryptAsset } from '../../shared/crypto'
let fixture: Awaited<ReturnType<typeof createDemo>>
test.beforeAll(async () => {
  fixture = await createDemo({ birthday: true, mixedRatios: true, remainingPhotos: 62 })
  fixture.archive.memories = fixture.archive.memories.filter(
    (memory) => !['photo-2', 'photo-5'].includes(memory.photoId!),
  )
  const old = await decryptArchive(fixture.envelope, fixture.password)
  const next = await encryptArchive(fixture.archive, fixture.password)
  for (const [file, bytes] of fixture.assets)
    fixture.assets.set(
      file,
      Buffer.from(
        await encryptAsset(
          await decryptAsset(new Uint8Array(bytes), old.key, fixture.envelope.publicationId, file),
          next.key,
          next.envelope.publicationId,
          file,
        ),
      ),
    )
  fixture.envelope = next.envelope
})
test.beforeEach(async ({ page }) => {
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: fixture.envelope }))
  await page.route('**/content/*.bin', (route) =>
    route.fulfill({
      body: fixture.assets.get(new URL(route.request().url()).pathname.split('/').at(-1)!)!,
    }),
  )
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
})
test('the final gallery excludes curated and birthday photos, opens full images and cleans up on return', async ({
  page,
}) => {
  const gallery = page.getByRole('region', { name: 'foto-foto lainnya', exact: true })
  await gallery.scrollIntoViewIfNeeded()
  await expect(gallery.locator('.canvas-photo')).toHaveCount(64)
  expect(
    await gallery
      .locator('.canvas-photo')
      .evaluateAll((elements) => elements.map((e) => e.getAttribute('data-photo-id'))),
  ).toEqual(['photo-2', 'photo-5', ...Array.from({ length: 62 }, (_, i) => `photo-${i + 6}`)])
  expect(
    await gallery.evaluate(
      (e) => !!e.previousElementSibling?.classList.contains('closing-chapter'),
    ),
  ).toBe(true)
  await gallery.getByRole('button', { name: 'lihat satu-satu', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'foto yang tersimpan', exact: true })
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('img')).toBeVisible()
  const alternativeText = (await dialog.locator('img').getAttribute('alt'))!
  expect(alternativeText.length).toBeGreaterThan(0)
  await expect(dialog.getByText(alternativeText, { exact: true })).toHaveCount(0)
  const url = (await dialog.locator('img').getAttribute('src'))!
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await dialog.getByRole('button', { name: 'foto berikutnya', exact: true }).click()
  await expect(dialog).toContainText('2 / 64')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(gallery.getByRole('button', { name: 'lihat satu-satu', exact: true })).toBeFocused()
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
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await gallery.getByRole('button', { name: 'lihat satu-satu', exact: true }).click()
  await dialog.getByRole('button', { name: 'tutup tempat ini', exact: true }).click()
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeVisible()
  await expect(gallery).toHaveCount(0)
  await expect(dialog).toHaveCount(0)
})
test('gallery zoom, photo movement and reset work by keyboard without page overflow', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const gallery = page.getByRole('region', { name: 'foto-foto lainnya', exact: true })
  await gallery.scrollIntoViewIfNeeded()
  const card = gallery.locator('.canvas-photo').first()
  await card.focus()
  const before = await card.getAttribute('style')
  await page.keyboard.press('ArrowRight')
  expect(await card.getAttribute('style')).not.toBe(before)
  const zoom = gallery.locator('output')
  const initial = await zoom.innerText()
  await gallery.getByRole('button', { name: 'perbesar galeri', exact: true }).click()
  await expect(zoom).not.toHaveText(initial)
  await gallery.getByRole('button', { name: 'atur ulang foto', exact: true }).click()
  await expect(card).toHaveAttribute('style', before!)
  await expect(zoom).toHaveText(initial)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('dragging, cancellation, canvas panning and subsequent photo opening stay independent', async ({
  page,
}) => {
  const gallery = page.getByRole('region', { name: 'foto-foto lainnya', exact: true })
  await gallery.scrollIntoViewIfNeeded()
  const card = gallery.locator('.canvas-photo').first()
  const before = await card.getAttribute('style')
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 45, box.y + box.height / 2 + 25, { steps: 5 })
  await page.mouse.up()
  await expect(card).not.toHaveAttribute('style', before!)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await gallery.getByRole('button', { name: 'lihat satu-satu', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  const canvas = gallery.locator('.photo-canvas')
  const point = await canvas.evaluate((e) => {
    const box = e.getBoundingClientRect()
    for (let y = box.top + 20; y < box.bottom - 20; y += 20)
      for (let x = box.left + 20; x < box.right - 20; x += 20)
        if (document.elementFromPoint(x, y) === e) return { x, y }
    throw new Error('No exposed canvas background')
  })
  const world = gallery.locator('.canvas-world')
  const initial = await world.getAttribute('style')
  await page.mouse.move(point.x, point.y)
  await page.mouse.down()
  await page.mouse.move(point.x - 70, point.y + 30, { steps: 5 })
  await expect(world).not.toHaveAttribute('style', initial!)
  await page.keyboard.press('Escape')
  const cancelled = await world.getAttribute('style')
  await page.mouse.move(point.x - 100, point.y + 90)
  await page.mouse.up()
  await expect(world).toHaveAttribute('style', cancelled!)
  await gallery.getByRole('button', { name: 'lihat semua', exact: true }).click()
  expect(Number((await gallery.locator('output').innerText()).replace('%', ''))).toBeLessThan(80)
  await gallery.locator('.canvas-photo').last().focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toContainText('64 / 64')
})

test('touch dragging and pinch zoom preserve native vertical scrolling on the background', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Native CDP touch dispatch is Chromium-only')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const gallery = page.getByRole('region', { name: 'foto-foto lainnya', exact: true })
  const canvas = gallery.locator('.photo-canvas')
  await canvas.scrollIntoViewIfNeeded()
  const card = gallery.locator('.canvas-photo').first()
  const box = (await card.boundingBox())!
  const input = await page.context().newCDPSession(page)
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }
  const before = await card.getAttribute('style')
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ ...point, x: point.x + 30, y: point.y + 45 }],
  })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(card).not.toHaveAttribute('style', before!)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const moved = (await card.boundingBox())!
  const center = { x: moved.x + moved.width / 2, y: moved.y + moved.height / 2 }
  const start = [
    { x: center.x - 20, y: center.y, id: 1 },
    { x: center.x + 20, y: center.y, id: 2 },
  ]
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: start })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [
      { ...start[0]!, x: center.x - 35 },
      { ...start[1]!, x: center.x + 35 },
    ],
  })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(gallery.locator('output')).not.toHaveText('80%')
  await gallery.getByRole('button', { name: 'atur ulang foto', exact: true }).click()
  await canvas.scrollIntoViewIfNeeded()
  const ground = await canvas.evaluate((e) => {
    const b = e.getBoundingClientRect()
    // Chromium expands touch hit areas around buttons; use a real finger-sized blank patch.
    for (let y = b.top + 40; y < Math.min(b.bottom - 120, innerHeight - 160); y += 20)
      for (let x = b.left + 40; x < b.right - 40; x += 20)
        if (
          [-30, 0, 30].every((dx) =>
            [-30, 0, 30].every((dy) => document.elementFromPoint(x + dx, y + dy) === e),
          )
        )
          return { x, y }
    throw new Error('No exposed canvas background')
  })
  const scroll = await page.evaluate(() => scrollY)
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [ground] })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: ground.x, y: ground.y + 100 }],
  })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(scroll - 20)
})

test('large collection stays contained and the viewer fits narrow and wide screens', async ({
  page,
  browserName,
}) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const gallery = page.getByRole('region', { name: 'foto-foto lainnya', exact: true })
    await gallery.scrollIntoViewIfNeeded()
    await gallery.getByRole('button', { name: 'atur ulang foto', exact: true }).click()
    await expect(gallery.locator('.canvas-photo img').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (browserName === 'chromium' && [390, 1440].includes(width))
      await gallery
        .locator('.photo-canvas')
        .screenshot({ path: `reports/photo-canvas-${width}.png` })
    await gallery.getByRole('button', { name: 'lihat satu-satu', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('img')).toBeVisible()
    expect(
      await dialog.evaluate((e) => {
        const b = e.getBoundingClientRect()
        return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight
      }),
    ).toBe(true)
    if (browserName === 'chromium' && [390, 1440].includes(width))
      await dialog.screenshot({ path: `reports/photo-viewer-${width}.png` })
    await page.keyboard.press('Escape')
  }
})

test('supported fullscreen exits safely when the viewer locks the archive', async ({ page }) => {
  test.skip(
    !(await page.evaluate(() => document.fullscreenEnabled)),
    'Fullscreen is unavailable in this browser',
  )
  const gallery = page.getByRole('region', { name: 'foto-foto lainnya', exact: true })
  await gallery.getByRole('button', { name: 'layar penuh', exact: true }).click()
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement?.className))
    .toBe('photo-canvas-section')
  await gallery.getByRole('button', { name: 'lihat satu-satu', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'tutup tempat ini', exact: true })
    .click()
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true)
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeVisible()
})
