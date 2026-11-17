import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createDemo } from '../../scripts/demo'
import { encryptArchive } from '../../shared/crypto'

let fixture: Awaited<ReturnType<typeof createDemo>>
test.beforeAll(async () => {
  fixture = await createDemo()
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
async function unlock(page: Page) {
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(
    page.getByRole('heading', { name: 'Before anything else, thank you.' }),
  ).toBeVisible()
}

test('keepsake note turns with keyboard and resets after locking', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  const note = page.getByRole('button', { name: 'Turn the note over' })
  await expect(note).toHaveAccessibleDescription(/a little.*thank you/)
  await note.focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('button', { name: 'Return to the front of the note' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Nothing to answer.', { exact: false })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Return to the front of the note' }),
  ).toHaveAccessibleDescription(/Nothing to answer/)
  await unlock(page)
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect(note).toHaveAttribute('aria-pressed', 'false')
})

test('native touch swipe navigates after pointer capture ends', async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'Native touch input uses Chromium CDP; cross-engine touch handling also covered by gallery flow',
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const input = await page.context().newCDPSession(page)
  await input.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await page.goto('./#moments')
  await unlock(page)
  const deck = page.locator('.polaroid')
  await deck.scrollIntoViewIfNeeded()
  const box = (await deck.boundingBox())!
  const x = box.x + box.width * 0.8,
    y = box.y + box.height / 2
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x - 120, y: y + 3 }],
  })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await input.detach()
})

test('keyboard focus survives a memory without a photo', async ({ page }) => {
  const archive = {
    ...fixture.archive,
    memories: fixture.archive.memories.map((memory, index) =>
      index === 1 ? { ...memory, photoId: undefined } : memory,
    ),
  }
  const { envelope } = await encryptArchive(archive, fixture.password)
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: envelope }))
  await page.goto('./#moments')
  await unlock(page)
  const gallery = page.getByRole('group', { name: 'Memory gallery' })
  await gallery.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await expect(gallery).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeVisible()
})

test('photo deck supports pointer drag, arrow keys and bounded selection', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === 'webkit',
    'Mouse drag is covered in desktop engines; touch is covered in the gallery flow',
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#moments')
  await unlock(page)
  const deck = page.getByRole('group', { name: 'Memory gallery' })
  await expect(deck).toBeVisible()
  const box = (await page.locator('.polaroid').boundingBox())!
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await deck.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('button', { name: 'Next memory' })).toBeDisabled()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
})

test('locks by default; validates input; rejects wrong password; unlocks, closes, and reloads safely', async ({
  page,
}) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'For your eyes only.' })).toBeVisible()
  await expect(page.getByText('[PERSONAL_GREETING_REQUIRED]', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(page.getByRole('alert')).toContainText('enter your passphrase')
  await page.getByLabel('Your passphrase', { exact: true }).fill(crypto.randomUUID())
  await page.getByRole('button', { name: 'Show passphrase' }).click()
  await expect(page.getByLabel('Your passphrase', { exact: true })).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(page.getByRole('alert')).toContainText('could not be opened')
  await unlock(page)
  await expect(page.getByLabel('Chapters')).toBeVisible()
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeFocused()
  await expect(page.getByText('[PERSONAL_GREETING_REQUIRED]', { exact: true })).toHaveCount(0)
  await unlock(page)
  await page.reload()
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeVisible()
})

test('gallery, deep links, letters, restart and no persistence', async ({ page, context }) => {
  await page.goto('./#wishes')
  await unlock(page)
  await expect(page.locator('#wishes')).toBeFocused()
  const summary = page.locator('summary').first()
  await summary.click()
  await expect(page.locator('details').first()).toHaveAttribute('open', '')
  await page.getByRole('link', { name: '02 Our little moments' }).click()
  await expect(page.getByRole('img', { name: /Synthetic geometric illustration 1/ })).toBeVisible()
  await page.getByRole('button', { name: 'Next memory' }).click()
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await page.getByRole('button', { name: 'View memory 3:', exact: false }).click()
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await page.getByRole('button', { name: 'Previous memory' }).click()
  await page.locator('.polaroid').evaluate((element) => {
    const start = new Event('touchstart')
    Object.defineProperty(start, 'touches', { value: [{ clientX: 280, clientY: 200 }] })
    element.dispatchEvent(start)
    const end = new Event('touchend')
    Object.defineProperty(end, 'changedTouches', { value: [{ clientX: 130, clientY: 204 }] })
    element.dispatchEvent(end)
  })
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await page.getByRole('link', { name: 'Read from the beginning' }).click()
  await expect(page.locator('#thanks')).toBeFocused()
  expect(
    await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length })),
  ).toEqual({ local: 0, session: 0 })
  expect(await context.cookies()).toEqual([])
  await context.setOffline(true)
  await page.getByRole('link', { name: '05 My wishes for you' }).click()
  await expect(page.locator('#wishes')).toBeFocused()
})

for (const failure of ['missing', 'version', 'tampered'] as const)
  test(`handles ${failure} encrypted manifest`, async ({ page }) => {
    await page.route('**/content/archive.json', (route) =>
      failure === 'missing'
        ? route.fulfill({ status: 404 })
        : route.fulfill({
            json:
              failure === 'version'
                ? { ...fixture.envelope, version: 99 }
                : {
                    ...fixture.envelope,
                    ciphertext: fixture.envelope.ciphertext.slice(0, -5) + 'AAAA=',
                  },
          }),
    )
    await page.goto('./')
    await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
    await page.getByRole('button', { name: 'Open this little place' }).click()
    await expect(page.getByRole('alert')).toContainText(
      failure === 'missing'
        ? 'not available'
        : failure === 'version'
          ? 'newer version'
          : 'could not be opened',
    )
    await expect(page.getByLabel('Chapters')).toHaveCount(0)
  })

test('missing media can be retried', async ({ page }) => {
  await page.route('**/content/*.bin', (route) => route.fulfill({ status: 404 }))
  await page.goto('./')
  await unlock(page)
  await page.getByRole('link', { name: '02 Our little moments' }).click()
  await expect(page.getByRole('button', { name: 'Try photograph again' })).toBeVisible()
  await page.getByRole('button', { name: 'Try photograph again' }).click()
  await expect(page.getByRole('button', { name: 'Try photograph again' })).toBeVisible()
})

test('failed reading-view download returns to a locked recoverable entrance', async ({ page }) => {
  await page.route('**/src/components/ArchiveView.vue*', (route) => route.abort())
  await page.route('**/assets/ArchiveView-*.js', (route) => route.abort())
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(page.getByRole('alert')).toContainText('Reload')
  await expect(page.getByRole('button', { name: 'Reload this page' })).toBeVisible()
  await expect(page.getByText('[PERSONAL_GREETING_REQUIRED]', { exact: true })).toHaveCount(0)
})

test('a valid personal text-only memory has no development photo placeholder', async ({ page }) => {
  const password = crypto.randomUUID()
  const { envelope } = await encryptArchive(
    {
      schemaVersion: 1,
      mode: 'personal',
      greeting: 'Synthetic test greeting',
      chapters: {
        thanks: ['Synthetic text'],
        colors: ['Synthetic text'],
        growth: ['Synthetic text'],
        closing: ['Synthetic text'],
      },
      memories: [
        {
          id: 'text-only',
          title: 'Synthetic text-only entry',
          caption: 'A test caption without an image.',
        },
      ],
      photos: [],
      wishes: [],
    },
    password,
  )
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: envelope }))
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(page.getByRole('heading', { name: 'Synthetic text-only entry' })).toBeVisible()
  await expect(page.getByText('[MEMORY_PHOTO_REQUIRED]', { exact: true })).toHaveCount(0)
})

test('untrusted markup is readable text and never executes', async ({ page }) => {
  const password = crypto.randomUUID()
  const literal = '<img src=x onerror="window.injected=true">'
  const { envelope } = await encryptArchive({ ...fixture.archive, greeting: literal }, password)
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: envelope }))
  await page.goto('./')
  await page.getByLabel('Your passphrase', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(page.getByText(literal, { exact: true })).toBeVisible()
  expect(await page.evaluate(() => 'injected' in window)).toBe(false)
})

test('chapter history and page restoration never restore unlocked content', async ({ page }) => {
  await page.goto('./')
  await unlock(page)
  await page.getByRole('link', { name: '03 The colors you brought' }).click()
  await page.getByRole('link', { name: '04 Growing in our own ways' }).click()
  await page.goBack()
  await expect(page.locator('#colors')).toBeFocused()
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })),
  )
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
  )
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeVisible()
  await expect(page.locator('.archive-page')).toHaveCount(0)
  await unlock(page)
  await page.goto('about:blank')
  await page.goBack()
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeVisible()
  await expect(page.locator('.archive-page')).toHaveCount(0)
})

test('keyboard and reduced motion keep all content usable', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'For your eyes only.' })).toBeVisible()
  // iOS WebKit tabs to form fields by default; desktop projects verify sequential link focus.
  if (testInfo.project.name === 'webkit')
    await page.getByRole('link', { name: 'Skip to content' }).focus()
  else await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await unlock(page)
  await page.locator('summary').first().focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('details').first()).toHaveAttribute('open', '')
  expect(
    await page
      .locator('.wish-body')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none')
})

test('automated accessibility checks locked and unlocked', async ({ page }) => {
  await page.goto('./')
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([])
  await unlock(page)
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([])
})

test('responsive layouts and synthetic visual evidence', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Viewport matrix captured once in Chromium')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width === 390 || width === 1440)
      await page.screenshot({ path: `reports/entrance-${width}.png`, fullPage: true })
  }
  await unlock(page)
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width === 390 || width === 1440)
      await page.screenshot({ path: `reports/archive-${width}.png`, fullPage: true })
  }
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.getByRole('link', { name: '02 Our little moments' }).click()
    await expect(
      page.getByRole('img', { name: /Synthetic geometric illustration 1/ }),
    ).toBeVisible()
    await page.screenshot({ path: `reports/gallery-${width}.png` })
  }
})
