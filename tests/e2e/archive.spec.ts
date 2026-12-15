import { test, expect, type Page, type CDPSession } from '@playwright/test'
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
async function unlockPicker(page: Page) {
  await page.getByLabel('Your passphrase', { exact: true }).fill(fixture.password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await expect(page.getByRole('heading', { name: 'ada surat buat kamu.' })).toBeVisible()
}
async function openGratitude(page: Page) {
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Before anything else, thank you.' }),
  ).toBeVisible()
}
async function unlock(page: Page) {
  const chapter = await page.evaluate(() => location.hash)
  await unlockPicker(page)
  await openGratitude(page)
  if (chapter && chapter !== '#thanks') {
    // Chapter tests explicitly navigate after choosing the letter; stale URLs never bypass the picker.
    const target = page.locator(`.chapter-nav a[href="${chapter}"]`)
    if (await target.count()) await target.click()
  }
}

async function nativeTouch(
  page: Page,
  input: CDPSession,
  event: { type: 'touchStart' | 'touchMove' | 'touchEnd'; touchPoints: { x: number; y: number }[] },
) {
  // Model human-paced touch phases. Instant CDP swipes suppress the next tap on Linux Chromium.
  await page.waitForTimeout(100)
  await input.send('Input.dispatchTouchEvent', event)
}

async function navigateMemory(page: Page, direction: 'ArrowLeft' | 'ArrowRight') {
  await page.getByRole('group', { name: 'Memory gallery' }).focus()
  await page.keyboard.press(direction)
}

test('single-sided color notes sway independently without hiding text and reset on lock', async ({
  page,
}) => {
  await page.goto('./#colors')
  await unlock(page)
  const first = page.getByRole('button', { name: /^Sway color note 1 / })
  const second = page.getByRole('button', { name: /^Sway color note 2 / })
  await expect(first).toHaveAccessibleName(
    'Sway color note 1 ' + fixture.archive.chapters.colors[0]!,
  )
  const height = await first.evaluate((el) => (el as HTMLElement).offsetHeight)
  await first.focus()
  await page.keyboard.press('Enter')
  await expect(first).toHaveClass(/is-swinging/)
  await expect(first).toBeFocused()
  await expect(second).not.toHaveClass(/is-swinging/)
  await expect(first).toHaveAccessibleName(
    'Sway color note 1 ' + fixture.archive.chapters.colors[0]!,
  )
  expect(await first.evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(height)
  await page.keyboard.press('Escape')
  await expect(first).not.toHaveClass(/is-swinging/)
  await page.keyboard.press('Space')
  await expect(first).toHaveClass(/is-swinging/)
  await expect(page.locator('.color-card-back')).toHaveCount(0)
  await expect(first).not.toHaveAttribute('aria-pressed')
  await page.getByRole('button', { name: 'Close this place' }).click()
  await unlock(page)
  await expect(first).not.toHaveClass(/is-swinging|is-pulling/)
})

test('color cards pull, swing past rest, settle and stop on cancellation', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'webkit', 'Desktop mouse drag; touch is covered separately')
  await page.goto('./#colors')
  await unlock(page)
  const card = page.getByRole('button', { name: /^Sway color note 1 / })
  await card.scrollIntoViewIfNeeded()
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 30, { steps: 8 })
  await expect(card).toHaveClass(/is-pulling/)
  await expect(card).toHaveAccessibleName(
    'Sway color note 1 ' + fixture.archive.chapters.colors[0]!,
  )
  expect(
    await card.evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--pull-x'))),
  ).toBeGreaterThan(0)
  await page.mouse.up()
  await expect(card).not.toHaveClass(/is-pulling/)
  await expect(card).toHaveClass(/is-swinging/)
  const angles = await card.evaluate(async (el) => {
    const values: number[] = []
    const deadline = performance.now() + 2000
    while (el.getAnimations().length && performance.now() < deadline) {
      const matrix = new DOMMatrix(getComputedStyle(el).transform)
      values.push(Math.atan2(matrix.b, matrix.a))
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    }
    return values
  })
  expect(angles.some((angle) => angle > 0.001)).toBe(true)
  expect(angles.some((angle) => angle < -0.001)).toBe(true)
  await expect(card).not.toHaveClass(/is-swinging/)
  await expect(card).toHaveCSS('--pull-x', '0px')
  await card.click()
  await expect(card).toHaveClass(/is-swinging/)
  await page.keyboard.press('Escape')
  await expect(card).not.toHaveClass(/is-swinging/)
  await card.scrollIntoViewIfNeeded()
  const resetBox = (await card.boundingBox())!
  await page.mouse.move(resetBox.x + resetBox.width / 2, resetBox.y + resetBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(resetBox.x + resetBox.width / 2 + 70, resetBox.y + resetBox.height / 2, {
    steps: 6,
  })
  await expect(card).toHaveClass(/is-pulling/)
  await card.dispatchEvent('pointercancel')
  await expect(card).not.toHaveClass(/is-pulling/)
  await page.mouse.up()
  await expect(card).not.toHaveClass(/is-swinging|is-pulling/)
})

test('native touch pulls color cards, preserves vertical scroll, and taps to sway', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Native touch is exercised through Chromium CDP')
  await page.setViewportSize({ width: 390, height: 844 })
  const input = await page.context().newCDPSession(page)
  await input.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await page.goto('./#colors')
  await unlock(page)
  const card = page.getByRole('button', { name: /^Sway color note 1 / })
  await card.scrollIntoViewIfNeeded()
  const box = (await card.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x + 70, y: y + 2 }],
  })
  await expect(card).toHaveClass(/is-pulling/)
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(card).not.toHaveClass(/is-pulling/)
  await expect(card).toHaveClass(/is-swinging/)
  await expect(card).not.toHaveClass(/is-swinging/)
  const scroll = await page.evaluate(() => window.scrollY)
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x, y: y - 100 }],
  })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scroll)
  await expect(card).toHaveAccessibleName(
    'Sway color note 1 ' + fixture.archive.chapters.colors[0]!,
  )
  await card.scrollIntoViewIfNeeded()
  // CDP input has no locator actionability wait; let native scrolling settle before aiming.
  await expect
    .poll(async () => {
      const before = (await card.boundingBox())!.y
      await page.evaluate(async () => {
        for (let frame = 0; frame < 6; frame++)
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      })
      return (await card.boundingBox())!.y === before
    })
    .toBe(true)
  await card.scrollIntoViewIfNeeded()
  await expect(card).toBeInViewport()
  const tapBox = (await card.boundingBox())!
  const point = { x: tapBox.x + tapBox.width / 2, y: tapBox.y + tapBox.height / 2 }
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(card).toHaveClass(/is-swinging/)
  await input.detach()
})

test('color cards respect reduced motion and keep long literal content readable', async ({
  page,
}) => {
  const literal =
    '<img src=x onerror="window.injected=true"> ' + 'A synthetic long note. '.repeat(80)
  const { envelope } = await encryptArchive(
    { ...fixture.archive, chapters: { ...fixture.archive.chapters, colors: [literal] } },
    fixture.password,
  )
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: envelope }))
  await page.setViewportSize({ width: 320, height: 700 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#colors')
  await unlock(page)
  const card = page.getByRole('button', { name: /^Sway color note 1 / })
  await expect(card).toHaveAccessibleName('Sway color note 1 ' + literal)
  expect(await page.evaluate(() => 'injected' in window)).toBe(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await card.focus()
  await page.keyboard.press('Enter')
  await expect(card).toHaveCSS('transform', 'none')
  expect(await card.evaluate((el) => el.getAnimations().length)).toBe(0)
  await page.keyboard.press('Escape')
  await expect(card).toHaveAccessibleName('Sway color note 1 ' + literal)
})

test('deck and film use different photographs and unroll independently without arrow buttons', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#moments')
  await unlock(page)
  await expect(page.getByRole('button', { name: 'Next memory', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Previous memory' })).toHaveCount(0)
  await expect(page.locator('.gallery-controls')).toHaveCount(0)
  const film = page.getByRole('region', { name: 'Film photographs' })
  await expect(film.locator('figure')).toHaveCount(3)
  await expect(film).toContainText('Film study 1')
  const filmText = await film.textContent()
  const gallery = page.getByRole('group', { name: 'Memory gallery' })
  await gallery.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  expect(await film.textContent()).toBe(filmText)
  await expect(film).toHaveAttribute('data-frame', '0')
  await film.focus()
  const pageY = await page.evaluate(() => scrollY)
  await page.keyboard.press('ArrowRight')
  await expect(film).toHaveAttribute('data-frame', '1')
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  expect(await page.evaluate(() => scrollY)).toBe(pageY)
  const deckPhotoIds = fixture.archive.memories
    .filter((memory) => memory.collection !== 'film')
    .map((memory) => memory.photoId)
  const filmPhotoIds = fixture.archive.memories
    .filter((memory) => memory.collection === 'film')
    .map((memory) => memory.photoId)
  expect(filmPhotoIds.length).toBeGreaterThan(0)
  expect(filmPhotoIds.some((id) => deckPhotoIds.includes(id))).toBe(false)
})

test('film leader unrolls and rewinds with keyboard, keeps captions immediate and resets on lock', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#moments')
  await unlock(page)
  const film = page.getByRole('region', { name: 'Film photographs' })
  const leader = page.getByRole('button', { name: 'Pull film out of the canister' })
  await leader.scrollIntoViewIfNeeded()
  await expect(film).toHaveAttribute('data-frame', '0')
  await leader.click()
  await expect(film).toHaveAttribute('data-frame', '1')
  await expect(page.locator('.film-caption')).toContainText('Film study 1')
  await film.focus()
  await page.keyboard.press('End')
  await expect(film).toHaveAttribute('data-frame', '3')
  await expect(page.locator('.film-caption')).toContainText('Film study 3')
  await page.keyboard.press('ArrowLeft')
  await expect(film).toHaveAttribute('data-frame', '2')
  await page.keyboard.press('Home')
  await expect(film).toHaveAttribute('data-frame', '0')
  await page.mouse.move(0, 0)
  await leader.focus()
  await page.locator('.film-leader').dispatchEvent('click')
  await expect(film).toHaveAttribute('data-frame', '1')
  await expect(page.locator('.film-caption')).toContainText('Film study 1')
  const frame = page.getByRole('button', { name: 'Show negative of Film study 2' })
  await frame.focus()
  await expect(film).toHaveAttribute('data-frame', '2')
  await page.keyboard.press('Enter')
  await expect(frame).toHaveAttribute('aria-pressed', 'true')
  await expect(frame.locator('..').locator('img')).toHaveCSS('filter', 'invert(1)')
  await expect(frame.locator('..').locator('img')).toHaveCSS('transform', 'none')
  expect(await film.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
  await page.keyboard.press('Space')
  await expect(frame).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('End')
  await expect(film).toBeFocused()
  await frame.focus()
  const tabKey = testInfo.project.name === 'webkit' ? 'Alt+Tab' : 'Tab'
  await page.keyboard.press(tabKey)
  await expect(page.getByRole('button', { name: 'Show negative of Film study 3' })).toBeFocused()
  await page.keyboard.press(tabKey)
  await expect(leader).toBeFocused()
  await expect(film).toHaveAttribute('data-frame', '0')
  const leaderBox = (await leader.boundingBox())!
  const filmBox = (await film.boundingBox())!
  expect(leaderBox.x).toBeGreaterThan(filmBox.x)
  expect(leaderBox.x + leaderBox.width).toBeLessThanOrEqual(filmBox.x + filmBox.width)
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect(film).toHaveCount(0)
  await unlock(page)
  await expect(film).toHaveAttribute('data-frame', '0')
})

test('film pulls from a fixed canister, suppresses drag clicks and keeps interrupted positions', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'webkit', 'Mouse drag; native touch is covered separately')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./#moments')
  await unlock(page)
  const film = page.getByRole('region', { name: 'Film photographs' })
  const leader = page.getByRole('button', { name: 'Pull film out of the canister' })
  await film.scrollIntoViewIfNeeded()
  const canister = page.locator('.film-canister')
  const anchor = await canister.boundingBox()
  const box = (await leader.boundingBox())!
  const x = box.x + box.width * 0.35,
    y = box.y + 55
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 105, y + 2, { steps: 8 })
  await expect(film).toHaveClass(/is-pulling/)
  expect(await canister.boundingBox()).toEqual(anchor)
  await page.mouse.up()
  await expect(film).toHaveAttribute('data-frame', '1')
  await expect(film).not.toHaveClass(/is-pulling/)
  await expect(film).toHaveCSS('--film-pull', '105px')
  const frame = page.getByRole('button', { name: 'Show negative of Film study 1' })
  await expect(frame).toHaveAttribute('aria-pressed', 'false')
  const frameBox = (await frame.boundingBox())!
  const fx = frameBox.x + frameBox.width * 0.7,
    fy = frameBox.y + 50
  await page.mouse.move(fx, fy)
  await page.mouse.down()
  await page.mouse.move(fx - 110, fy, { steps: 8 })
  await page.mouse.up()
  await expect(film).toHaveAttribute('data-frame', '0')
  await expect(frame).toHaveAttribute('aria-pressed', 'false')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 80, y, { steps: 6 })
  await leader.dispatchEvent('pointercancel')
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '80px')
  await expect(film).not.toHaveClass(/is-pulling/)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 90, y, { steps: 6 })
  await expect(film).toHaveClass(/is-pulling/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(film).toHaveClass(/is-motionless/)
  await expect(film).not.toHaveClass(/is-pulling/)
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '170px')
  await expect(film).not.toHaveClass(/is-pulling/)
  expect(await film.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
  await film.focus()
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowRight')
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(film).toHaveAttribute('data-frame', '1')
  await expect(film).toHaveCSS('--film-pull', '208px')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('film mouse follows tiny and diagonal movements and keeps its position when interrupted', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === 'webkit',
    'Mouse/pen input; native touch scrolling is tested separately',
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('./#moments')
  await unlock(page)
  const film = page.getByRole('region', { name: 'Film photographs' })
  const leader = page.getByRole('button', { name: 'Pull film out of the canister' })
  await film.scrollIntoViewIfNeeded()
  const box = (await leader.boundingBox())!
  const x = box.x + 45,
    y = box.y + 65
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 2, y + 14)
  await expect(film).toHaveCSS('--film-pull', '2px')
  await page.mouse.move(x + 45, y + 90, { steps: 8 })
  await expect(film).toHaveCSS('--film-pull', '45px')
  await page.mouse.move(x + 21, y + 120, { steps: 5 })
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '21px')
  const next = (await leader.boundingBox())!
  await page.mouse.move(next.x + 45, next.y + 65)
  await page.mouse.down()
  await page.mouse.move(next.x + 85, next.y + 155, { steps: 8 })
  await expect(film).toHaveCSS('--film-pull', '61px')
  await leader.dispatchEvent('pointercancel')
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '61px')
  await expect(film).not.toHaveClass(/is-pulling/)
  await expect(page.locator('.film-frame-trigger[aria-pressed="true"]')).toHaveCount(0)
})

test('film moves freely across frames and keeps arbitrary positions when re-grabbed or rewound', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'webkit', 'Mouse drag; native touch is covered separately')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('./#moments')
  await unlock(page)
  const film = page.getByRole('region', { name: 'Film photographs' })
  await film.scrollIntoViewIfNeeded()
  const leader = page.getByRole('button', { name: 'Pull film out of the canister' })
  const box = (await leader.boundingBox())!
  const x = box.x + 45,
    y = box.y + 65
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 450, y, { steps: 15 })
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '450px')
  const strip = page.locator('.film-strip')
  const before = await strip.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41)
  const frame = page.getByRole('button', { name: 'Show negative of Film study 1' })
  const frameBox = (await frame.boundingBox())!
  const fx = frameBox.x + frameBox.width / 2,
    fy = frameBox.y + 60
  await page.mouse.move(fx, fy)
  await page.mouse.down()
  expect(
    await strip.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41),
  ).toBeCloseTo(before, 1)
  await page.mouse.move(fx - 73, fy, { steps: 8 })
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '377px')
  expect(await strip.evaluate((el) => el.getAnimations().length)).toBe(0)
  const rewindBox = (await frame.boundingBox())!
  const rx = rewindBox.x + rewindBox.width / 2
  await page.mouse.move(rx, fy)
  await page.mouse.down()
  await page.mouse.move(rx + 800, fy, { steps: 15 })
  await expect(film).toHaveCSS('--film-pull', '624px')
  await page.mouse.move(rx + 763, fy, { steps: 3 })
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '587px')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(() =>
      film.evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--film-pull'))),
    )
    .toBeCloseTo((587 / 208) * 168, 1)
})

test('film hover zooms only the image into a negative and keeps the inset caption still', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === 'webkit',
    'Desktop hover; touch and keyboard activation have separate coverage',
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('./#moments')
  await unlock(page)
  const film = page.getByRole('region', { name: 'Film photographs' })
  await film.scrollIntoViewIfNeeded()
  await film.focus()
  await page.keyboard.press('End')
  await expect(film).toHaveCSS('border-top-width', '0px')
  await expect(film).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.mouse.move(0, 0)
  const frame = page.locator('.film-frame').first()
  const picture = frame.locator('img')
  await expect(picture).toBeVisible()
  await expect(picture).toHaveCSS('filter', 'invert(0)')
  const exposure = frame.locator('.film-exposure')
  const caption = frame.locator('.film-photo-caption')
  const before = await exposure.boundingBox()
  const captionBefore = await caption.boundingBox()
  await expect(caption).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.75)')
  expect(captionBefore!.x - before!.x).toBeGreaterThanOrEqual(10)
  expect(
    before!.y + before!.height - captionBefore!.y - captionBefore!.height,
  ).toBeGreaterThanOrEqual(10)
  await page.mouse.move(before!.x + before!.width / 2, before!.y + before!.height / 2)
  await expect(picture).toHaveCSS('filter', 'invert(1)')
  await expect
    .poll(() => picture.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a))
    .toBeGreaterThan(1.04)
  expect(await exposure.boundingBox()).toEqual(before)
  expect(await caption.boundingBox()).toEqual(captionBefore)
  await expect(frame).toHaveCSS('transform', 'none')
  await page.mouse.move(0, 0)
  await expect(picture).toHaveCSS('filter', 'invert(0)')
  await expect
    .poll(() => picture.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a))
    .toBe(1)
})

test('native touch unrolls film, taps a frame and preserves vertical page scrolling', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Native touch is exercised through Chromium CDP')
  await page.setViewportSize({ width: 390, height: 844 })
  const input = await page.context().newCDPSession(page)
  await input.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await page.goto('./#moments')
  await unlock(page)
  const film = page.getByRole('region', { name: 'Film photographs' })
  await film.scrollIntoViewIfNeeded()
  const leader = page.getByRole('button', { name: 'Pull film out of the canister' })
  const box = (await leader.boundingBox())!
  const x = box.x + 45,
    y = box.y + 65
  await nativeTouch(page, input, { type: 'touchStart', touchPoints: [{ x, y }] })
  await nativeTouch(page, input, {
    type: 'touchMove',
    touchPoints: [{ x: x + 105, y: y + 2 }],
  })
  await expect(film).toHaveClass(/is-pulling/)
  await nativeTouch(page, input, { type: 'touchEnd', touchPoints: [] })
  await expect(film).toHaveAttribute('data-frame', '1')
  const frame = page.getByRole('button', { name: 'Show negative of Film study 1' })
  await frame.click({ trial: true })
  const frameBox = (await frame.boundingBox())!
  const point = { x: frameBox.x + frameBox.width / 2, y: frameBox.y + frameBox.height / 2 }
  await nativeTouch(page, input, { type: 'touchStart', touchPoints: [point] })
  await nativeTouch(page, input, { type: 'touchEnd', touchPoints: [] })
  await expect(frame).toHaveAttribute('aria-pressed', 'true')
  const picture = frame.locator('..').locator('img')
  await expect(picture).toHaveCSS('filter', 'invert(1)')
  await nativeTouch(page, input, { type: 'touchStart', touchPoints: [point] })
  await nativeTouch(page, input, { type: 'touchEnd', touchPoints: [] })
  await expect(frame).toHaveAttribute('aria-pressed', 'false')
  await expect(picture).toHaveCSS('filter', 'invert(0)')
  const pageY = await page.evaluate(() => scrollY)
  await nativeTouch(page, input, { type: 'touchStart', touchPoints: [point] })
  await nativeTouch(page, input, {
    type: 'touchMove',
    touchPoints: [{ x: point.x, y: point.y - 90 }],
  })
  await nativeTouch(page, input, { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(pageY)
  await expect(film).toHaveAttribute('data-frame', '1')
  await expect(film).not.toHaveClass(/is-pulling/)
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeAttached()
  await input.detach()
})

test('touch feedback follows horizontal drag and cancels cleanly', async ({ page }) => {
  await page.goto('./#moments')
  await unlock(page)
  const deck = page.locator('.polaroid')
  await deck.evaluate((element) => {
    for (const [type, x, y] of [
      ['touchstart', 280, 200],
      ['touchmove', 180, 202],
    ] as const) {
      const event = new Event(type)
      Object.defineProperty(event, 'touches', {
        value: [{ identifier: 1, clientX: x, clientY: y }],
      })
      element.dispatchEvent(event)
    }
  })
  await expect(deck).toHaveClass(/is-dragging/)
  expect(
    await deck.evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--drag-x'))),
  ).toBeLessThan(-50)
  await deck.evaluate((element) => element.dispatchEvent(new Event('touchcancel')))
  await expect(deck).not.toHaveClass(/is-dragging/)
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeVisible()
  await deck.evaluate((element) => {
    for (const [type, x, y] of [
      ['touchstart', 280, 200],
      ['touchmove', 275, 280],
      ['touchend', 160, 240],
    ] as const) {
      const event = new Event(type)
      const point = [{ identifier: 1, clientX: x, clientY: y }]
      Object.defineProperty(event, type === 'touchend' ? 'changedTouches' : 'touches', {
        value: point,
      })
      element.dispatchEvent(event)
    }
  })
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeVisible()
})

test('photo deck moves the outgoing photograph behind the stack and respects reduced motion', async ({
  page,
}) => {
  await page.goto('./#moments')
  await unlock(page)
  await navigateMemory(page, 'ArrowRight')
  const departing = page.locator('.deck-departing')
  await expect(departing).toHaveCount(1)
  expect(
    await departing.evaluate((el) => {
      const animation = el.getAnimations()[0]!
      return (animation.effect as KeyframeEffect)
        .getKeyframes()
        .some((frame) => String(frame.transform).includes('translateX(-'))
    }),
  ).toBe(true)
  await expect(departing).toHaveCount(0)
  await navigateMemory(page, 'ArrowLeft')
  await expect(departing).toHaveCount(1)
  expect(
    await departing.evaluate((el) => {
      const animation = el.getAnimations()[0]!
      return (animation.effect as KeyframeEffect)
        .getKeyframes()
        .some((frame) => /^translateX\([1-9]/.test(String(frame.transform)))
    }),
  ).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(departing).toHaveCount(0)
  await navigateMemory(page, 'ArrowRight')
  await expect(page.locator('.polaroid-face')).toHaveCSS('transform', 'none')
  expect(
    await page.locator('.polaroid').evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0)
})

test('photo deck click and keyboard cycle once, keep captions in sync and clean up on lock', async ({
  page,
}) => {
  await page.goto('./#moments')
  await unlock(page)
  const next = page.getByRole('button', {
    name: 'Next photograph. Drag sideways or click to browse.',
  })
  await expect(next).toBeVisible()
  // Finish positioning after chapter navigation before capturing the media URL.
  await next.scrollIntoViewIfNeeded()
  await expect(next).toBeInViewport({ ratio: 0.99 })
  await expect(page.locator('.deck-back')).toHaveCount(2)
  const firstImage = page.locator('.polaroid-face img')
  await expect(firstImage).toBeVisible()
  const firstUrl = await firstImage.getAttribute('src')
  await next.click()
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await expect(page.locator('.deck-departing')).toHaveCount(1)
  await expect(page.locator('.deck-departing img')).toHaveAttribute('src', firstUrl!)
  await expect(page.locator('.deck-departing')).toHaveCount(0)
  expect(
    await page.evaluate(async (url) => {
      try {
        await fetch(url!)
        return false
      } catch {
        return true
      }
    }, firstUrl),
  ).toBe(true)
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await expect(page.locator('.deck-departing')).toHaveCount(0)
  await page.keyboard.press('Space')
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeVisible()
  await expect(page.locator('.film-frame-trigger[aria-pressed="true"]')).toHaveCount(0)
  await expect(page.locator('.film-strip')).toContainText('Film study 1')
  const urls = await page
    .locator('img[src^="blob:"]')
    .evaluateAll((images) => images.map((image) => (image as HTMLImageElement).src))
  await page.getByRole('button', { name: 'Close this place' }).click()
  expect(
    await page.evaluate(
      async (urls) =>
        Promise.all(
          urls.map(async (url) => {
            try {
              await fetch(url)
              return false
            } catch {
              return true
            }
          }),
        ),
      urls,
    ),
  ).toEqual(urls.map(() => true))
  await expect(page.locator('.deck-departing, .deck-back, .polaroid')).toHaveCount(0)
  await unlock(page)
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeVisible()
})

test('photo deck drags both ways advance once and short pulls return without selection', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'webkit', 'Mouse gesture; native touch has separate coverage')
  await page.goto('./#moments')
  await unlock(page)
  const deck = page.locator('.polaroid')
  await deck.scrollIntoViewIfNeeded()
  for (const [dx, title] of [
    [90, 'Something worth remembering'],
    [-90, 'An ordinary day'],
  ] as const) {
    const box = (await deck.boundingBox())!
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + 3, { steps: 8 })
    await expect(deck).toHaveClass(/is-dragging/)
    await page.mouse.up()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await expect(deck).not.toHaveClass(/is-shuffling/)
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
  }
  const box = (await deck.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 25, y, { steps: 5 })
  await page.mouse.up()
  await expect(deck).toHaveCSS('--drag-x', '0px')
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await page
    .getByRole('button', { name: 'Next photograph. Drag sideways or click to browse.' })
    .click()
  await navigateMemory(page, 'ArrowRight')
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await expect(page.locator('.deck-departing')).toHaveCount(0)
  await expect(page.locator('.polaroid-face')).toHaveCount(1)
})

test('hanging cards keep their upper anchor fixed while pulling freely and settling', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === 'webkit',
    'Desktop mouse drag; hanging touch has a separate native-input test',
  )
  await page.goto('./')
  await unlockPicker(page)
  await openGratitude(page)
  const note = page.getByRole('button', { name: 'Sway the keepsake note' })
  await note.scrollIntoViewIfNeeded()
  const anchor = page.locator('.note-anchor')
  const anchorBefore = await anchor.evaluate((el) => ({
    x: el.getBoundingClientRect().x,
    y: el.getBoundingClientRect().y + scrollY,
  }))
  const box = (await note.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 140, y + 90, { steps: 10 })
  await expect(note).toHaveClass(/is-pulling/)
  expect(
    Math.abs(
      await note.evaluate((el) =>
        parseFloat((el as HTMLElement).style.getPropertyValue('--pull-x')),
      ),
    ),
  ).toBeGreaterThan(90)
  expect(
    await note.evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--pull-y'))),
  ).toBeGreaterThan(50)
  const anchorAfter = await anchor.evaluate((el) => ({
    x: el.getBoundingClientRect().x,
    y: el.getBoundingClientRect().y + scrollY,
  }))
  expect(Math.abs(anchorAfter.x - anchorBefore.x)).toBeLessThan(0.5)
  expect(Math.abs(anchorAfter.y - anchorBefore.y)).toBeLessThan(0.5)
  const connection = await page
    .locator('.note-rope-path')
    .first()
    .evaluate((el) => {
      const path = el as SVGPathElement
      const endpoint = path
        .getPointAtLength(path.getTotalLength())
        .matrixTransform(path.getScreenCTM()!)
      const socket = document.querySelector('.note-socket')!.getBoundingClientRect()
      return Math.hypot(
        endpoint.x - socket.x - socket.width / 2,
        endpoint.y - socket.y - socket.height / 2,
      )
    })
  expect(connection).toBeLessThan(1)
  await expect(note).toHaveAccessibleName(/a little.*thank you/)
  await page.mouse.up()
  await expect(note).toHaveClass(/is-swinging/)
  await expect(note).not.toHaveClass(/is-swinging|is-pulling/, { timeout: 4000 })
  expect(await anchor.evaluate((el) => el.getBoundingClientRect().x)).toBeCloseTo(anchorBefore.x, 1)
  await expect(note).toHaveCSS('--pull-x', '0px')
})

test('hanging cards support every drag direction, continuous re-grab and cancellation', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'webkit', 'Desktop captured-pointer input')
  await page.goto('./')
  await unlock(page)
  const note = page.getByRole('button', { name: 'Sway the keepsake note' })
  for (const [dx, dy] of [
    [-120, 0],
    [80, 0],
    [0, -100],
    [0, 100],
    [-180, -120],
  ]) {
    const box = (await note.boundingBox())!
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx!, y + dy!, { steps: 8 })
    await expect(note).toHaveClass(/is-pulling/)
    const displacement = await note.evaluate((el) => ({
      x: parseFloat((el as HTMLElement).style.getPropertyValue('--pull-x')),
      y: parseFloat((el as HTMLElement).style.getPropertyValue('--pull-y')),
    }))
    if (dx) expect(Math.sign(displacement.x)).toBe(Math.sign(dx))
    if (dy) expect(Math.sign(displacement.y)).toBe(Math.sign(dy))
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(note).not.toHaveClass(/is-pulling|is-swinging/)
  }
  await note.click()
  await expect(note).toHaveClass(/is-swinging/)
  await note.evaluate((el) => {
    el.addEventListener(
      'pointerdown',
      () => {
        const before = getComputedStyle(el).transform
        requestAnimationFrame(() => {
          ;(el as HTMLElement).dataset.grabStable = String(
            before === getComputedStyle(el).transform,
          )
        })
      },
      { capture: true, once: true },
    )
  })
  const box = (await note.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect(note).toHaveAttribute('data-grab-stable', 'true')
  await page.mouse.move(box.x + box.width / 2 - 100, box.y + box.height / 2 + 50, { steps: 8 })
  await expect(note).toHaveClass(/is-pulling/)
  await note.dispatchEvent('pointercancel')
  await page.mouse.up()
  await expect(note).toHaveClass(/is-swinging/)
  await expect(note).not.toHaveClass(/is-pulling|is-swinging/, { timeout: 4000 })
  await note.click()
  await expect(note).toHaveClass(/is-swinging/)
  await page.setViewportSize({ width: 1000, height: 800 })
  await expect(note).not.toHaveClass(/is-swinging/)
  await expect(note).toHaveCSS('--pull-x', '0px')
})

test('hanging card native touch preserves scrolling and supports a two-axis pull', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Native touch uses Chromium CDP')
  await page.setViewportSize({ width: 390, height: 844 })
  const input = await page.context().newCDPSession(page)
  await input.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await page.goto('./')
  await unlockPicker(page)
  const note = page.getByRole('button', { name: 'Sway the keepsake note' })
  await openGratitude(page)
  await note.scrollIntoViewIfNeeded()
  const box = (await note.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x + 55, y: y + 2 }],
  })
  await expect(note).toHaveClass(/is-pulling/)
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x + 65, y: y + 65 }],
  })
  await expect(note).toHaveClass(/is-pulling/)
  await expect
    .poll(() =>
      note.evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue('--pull-y'))),
    )
    .toBeGreaterThan(30)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(note).toHaveClass(/is-swinging/)
  await expect(note).not.toHaveClass(/is-pulling|is-swinging/, { timeout: 4000 })
  const scrollBox = (await note.boundingBox())!
  const scrollX = scrollBox.x + scrollBox.width / 2,
    scrollY = scrollBox.y + scrollBox.height / 2
  const scroll = await page.evaluate(() => window.scrollY)
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: scrollX, y: scrollY }],
  })
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: scrollX, y: scrollY - 100 }],
  })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scroll)
  await expect(note).not.toHaveClass(/is-pulling/)
  await input.detach()
})

test('hanging animation frames stop at rest, reduced motion, hidden page and lock', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    const pending = new Set<number>()
    Object.assign(window, { pendingHangingFrames: () => pending.size })
    window.requestAnimationFrame = (callback) => {
      const id = request((time) => {
        pending.delete(id)
        callback(time)
      })
      pending.add(id)
      return id
    }
    window.cancelAnimationFrame = (id) => {
      pending.delete(id)
      cancel(id)
    }
  })
  const pending = () =>
    page.evaluate(() =>
      (window as unknown as { pendingHangingFrames: () => number }).pendingHangingFrames(),
    )
  await page.goto('./')
  await unlock(page)
  const note = page.getByRole('button', { name: 'Sway the keepsake note' })
  await note.click()
  await expect(note).toHaveClass(/is-swinging/)
  await expect.poll(pending).toBeGreaterThan(0)
  await expect(note).not.toHaveClass(/is-swinging/, { timeout: 4000 })
  await expect.poll(pending).toBe(0)
  await note.click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(pending).toBe(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await note.click()
  await expect(note).toHaveClass(/is-swinging/)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(pending).toBe(0)
  await expect(note).toHaveCSS('--pull-x', '0px')
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  await openGratitude(page)
  await note.click()
  await expect(note).toHaveClass(/is-swinging/)
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect.poll(pending).toBe(0)
  await expect(note).toHaveCount(0)
})

test('interior keepsake notes sway with keyboard and always keep their front', async ({ page }) => {
  await page.goto('./')
  await unlock(page)
  const note = page.getByRole('button', { name: 'Sway the keepsake note' })
  await expect(note).toHaveAccessibleName(/a little.*thank you/)
  await note.focus()
  await page.keyboard.press('Enter')
  await expect(note).toHaveClass(/is-swinging/)
  await expect(note).toHaveAccessibleName(/a little.*thank you/)
  await expect(page.getByText('Nothing to answer.', { exact: false })).toHaveCount(0)
  await expect(note).not.toHaveAttribute('aria-pressed')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(note).not.toHaveClass(/is-swinging/)
  await expect(note).toHaveCSS('transform', 'none')
  await page.getByRole('button', { name: 'pilih surat lain' }).click()
  await openGratitude(page)
  await expect(note).toHaveAccessibleName(/a little.*thank you/)
  await note.click()
  expect(await note.evaluate((el) => el.getAnimations().length)).toBe(0)
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect(note).toHaveCount(0)
})

test('native touch swipe navigates after pointer capture ends', async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'Native touch input uses Chromium CDP; cross-engine touch handling also covered by gallery flow',
  )
  await page.setViewportSize({ width: 390, height: 844 })
  const input = await page.context().newCDPSession(page)
  await input.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await page.goto('./#moments')
  await unlock(page)
  const deck = page.locator('.polaroid')
  await deck.scrollIntoViewIfNeeded()
  const box = (await deck.boundingBox())!
  const x = box.x + box.width * 0.8,
    y = box.y + box.height / 2
  await nativeTouch(page, input, { type: 'touchStart', touchPoints: [{ x, y }] })
  await nativeTouch(page, input, {
    type: 'touchMove',
    touchPoints: [{ x: x - 120, y: y + 3 }],
  })
  await nativeTouch(page, input, { type: 'touchEnd', touchPoints: [] })
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await expect(deck).not.toHaveClass(/is-shuffling/)
  let currentBox = (await deck.boundingBox())!
  let point = { x: currentBox.x + currentBox.width / 2, y: currentBox.y + currentBox.height / 2 }
  await nativeTouch(page, input, { type: 'touchStart', touchPoints: [point] })
  await nativeTouch(page, input, {
    type: 'touchMove',
    touchPoints: [{ x: point.x + 90, y: point.y + 2 }],
  })
  await nativeTouch(page, input, { type: 'touchEnd', touchPoints: [] })
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await expect(deck).not.toHaveClass(/is-shuffling/)
  currentBox = (await deck.boundingBox())!
  point = { x: currentBox.x + currentBox.width / 2, y: currentBox.y + currentBox.height / 2 }
  await nativeTouch(page, input, { type: 'touchStart', touchPoints: [point] })
  await nativeTouch(page, input, { type: 'touchEnd', touchPoints: [] })
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeVisible()
  await input.detach()
})

test('one photograph remains readable without artificial deck layers or cycling', async ({
  page,
}) => {
  const { envelope } = await encryptArchive(
    { ...fixture.archive, memories: fixture.archive.memories.slice(0, 1) },
    fixture.password,
  )
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: envelope }))
  await page.goto('./#moments')
  await unlock(page)
  const trigger = page.getByRole('button', {
    name: 'Next photograph. Drag sideways or click to browse.',
  })
  await expect(trigger).toHaveAttribute('aria-disabled', 'true')
  await expect(page.locator('.deck-back, .film-roll')).toHaveCount(0)
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.deck-departing')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Next memory', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Previous memory' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeVisible()
})

test('film-only archives show independent frames without an empty deck', async ({ page }) => {
  const { envelope } = await encryptArchive(
    {
      ...fixture.archive,
      memories: fixture.archive.memories.filter((memory) => memory.collection === 'film'),
    },
    fixture.password,
  )
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: envelope }))
  await page.goto('./#moments')
  await unlock(page)
  await expect(
    page.getByRole('region', { name: 'Film photographs' }).locator('figure'),
  ).toHaveCount(3)
  await expect(page.locator('.polaroid, .memory-caption, .gallery-controls')).toHaveCount(0)
  await expect(page.locator('#moments .empty-state')).toHaveCount(0)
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
  await page.getByRole('button', { name: 'Next memory note' }).click()
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await navigateMemory(page, 'ArrowLeft')
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('heading', { name: 'A place for a little moment' })).toBeVisible()
  const photograph = page.getByRole('button', {
    name: 'Next photograph. Drag sideways or click to browse.',
  })
  await photograph.focus()
  await page.keyboard.press('Enter')
  const note = page.getByRole('button', { name: 'Next memory note' })
  await expect(note).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await expect(photograph).toBeFocused()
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
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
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
  await navigateMemory(page, 'ArrowRight')
  await expect(page.getByRole('heading', { name: 'Something worth remembering' })).toBeVisible()
  await navigateMemory(page, 'ArrowRight')
  await expect(page.getByRole('heading', { name: 'An ordinary day' })).toBeVisible()
  await navigateMemory(page, 'ArrowLeft')
  await expect(page.locator('.polaroid')).not.toHaveClass(/is-shuffling/)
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
  await page.route('**/src/components/LetterCollection.vue*', (route) => route.abort())
  await page.route('**/assets/LetterCollection-*.js', (route) => route.abort())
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
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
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
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
  await expect(page.getByText(literal, { exact: true })).toBeVisible()
  expect(await page.evaluate(() => 'injected' in window)).toBe(false)
})

test('dated Indonesian passages keep paragraphs, note grouping and dates private until unlock', async ({
  page,
}, testInfo) => {
  const password = crypto.randomUUID()
  const note = {
    title: 'Catatan contoh',
    dateLabel: '12–13 Januari 2030',
    paragraphs: ['Paragraf contoh pertama. '.repeat(8), 'Paragraf contoh kedua. '.repeat(8)],
  }
  const { envelope } = await encryptArchive(
    {
      schemaVersion: 1,
      mode: 'personal',
      language: 'id',
      greeting: 'Sapaan contoh',
      chapters: {
        thanks: ['Pembuka contoh'],
        colors: [note, { ...note, dateLabel: undefined }, note],
        growth: [
          { dateLabel: 'Berangkat dari percakapan contoh.', paragraphs: ['Refleksi contoh'] },
        ],
        closing: ['Penutup contoh'],
      },
      memories: [
        {
          id: 'dated',
          title: 'Cerita contoh',
          dateLabel: '14 Januari 2030',
          caption: 'Paragraf satu.\n\nParagraf dua.',
        },
        { id: 'next', title: 'Cerita berikutnya', caption: 'Tanpa tanggal.' },
      ],
      photos: [],
      wishes: [],
    },
    password,
  )
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: envelope }))
  await page.goto('./')
  await expect(page.getByText(note.title)).toHaveCount(0)
  await page.getByLabel('Your passphrase', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Open this little place' }).click()
  await page
    .getByRole('button', { name: 'buka saat kamu pertama kali buka ini', exact: true })
    .click()
  await expect(page.locator('.memory-caption .story-date')).toHaveText('14 Januari 2030')
  await expect(page.locator('.memory-caption .memory-prose > p')).toHaveCount(2)
  await expect(page.locator('.memory-caption')).toHaveAttribute('lang', 'id')
  await expect(page.locator('.color-card')).toHaveCount(3)
  await expect(page.locator('.color-card').first()).toHaveAccessibleName(
    /Catatan contoh.*12–13 Januari 2030.*Paragraf contoh pertama/,
  )
  await expect(page.locator('.color-card').nth(1).locator('.story-date')).toHaveCount(0)
  await expect(page.locator('.polaroid-face .photo-placeholder')).toBeVisible()
  await expect(page.locator('.polaroid-face .photo-number')).toContainText('Cerita contoh')
  await expect(page.locator('.polaroid-face .photo-number')).toContainText('14 Januari 2030')
  const film = page.getByRole('region', { name: 'Film photographs' })
  await expect(film.locator('.film-frame .photo-placeholder')).toHaveCount(2)
  await page
    .getByRole('button', { name: 'Next photograph. Drag sideways or click to browse.' })
    .click()
  await expect(page.getByRole('heading', { name: 'Cerita berikutnya' })).toBeVisible()
  await expect(page.locator('.memory-caption .story-date')).toHaveCount(0)
  await expect(film).toHaveCSS('--film-pull', '0px')
  await film.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.film-caption h3')).toHaveText('Cerita contoh')
  await expect(page.locator('.film-caption .story-date')).toHaveText('14 Januari 2030')
  await expect(page.locator('.film-caption')).toContainText('Paragraf dua.')
  await expect(page.locator('.memory-caption h3')).toHaveText('Cerita berikutnya')
  await expect(page.locator('.sample-notice, .memory-gallery img')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  if (testInfo.project.name === 'chromium') {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.locator('.moments-chapter').screenshot({
        path: `reports/placeholder-album-${width}.png`,
        style: '.archive-header { visibility: hidden; }',
      })
      await page.locator('.colors-chapter').scrollIntoViewIfNeeded()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      await page.locator('.colors-chapter').screenshot({
        path: `reports/dated-notes-${width}.png`,
        style: '.archive-header { visibility: hidden; }',
      })
    }
  }
  await expect(page.locator('.deck-departing')).toHaveCount(0)
  await expect(film).toHaveClass(/is-motionless/)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect(page.getByText(note.title)).toHaveCount(0)
  await expect(page.getByText('Penutup contoh')).toHaveCount(0)
})

test('photo-free placeholders retain deck gestures and continuous independent film pulling', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'webkit', 'Mouse gesture; native touch has separate coverage')
  const memories = fixture.archive.memories
    .filter((memory) => memory.collection !== 'film')
    .map((memory) => ({ id: memory.id, title: memory.title, caption: memory.caption }))
  const { envelope } = await encryptArchive(
    { ...fixture.archive, memories, photos: [] },
    fixture.password,
  )
  await page.route('**/content/archive.json', (route) => route.fulfill({ json: envelope }))
  await page.goto('./#moments')
  await unlock(page)
  const deck = page.locator('.polaroid')
  const film = page.locator('.film-stage')
  await expect(page.locator('.deck-back .photo-placeholder')).toHaveCount(2)
  await deck.scrollIntoViewIfNeeded()
  const card = (await deck.boundingBox())!
  await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2)
  await page.mouse.down()
  await page.mouse.move(card.x + card.width / 2 + 100, card.y + card.height / 2, { steps: 6 })
  await expect(deck).toHaveClass(/is-dragging/)
  await page.mouse.up()
  await expect(page.locator('.memory-caption h3')).toHaveText(memories[1]!.title)
  await expect(page.locator('.deck-departing')).toHaveCount(0)
  await expect(film).toHaveCSS('--film-pull', '0px')
  const leader = page.locator('.film-leader')
  await leader.scrollIntoViewIfNeeded()
  const handle = (await leader.boundingBox())!
  const point = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }
  await page.mouse.move(point.x, point.y)
  await page.mouse.down()
  await page.mouse.move(point.x + 137, point.y + 23, { steps: 6 })
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '137px')
  await page.mouse.down()
  await page.mouse.move(point.x + 100, point.y + 24, { steps: 4 })
  await page.mouse.up()
  await expect(film).toHaveCSS('--film-pull', '100px')
  await film.focus()
  await page.keyboard.press('ArrowRight')
  const frame = page.locator('.film-frame').first()
  const placeholder = frame.locator('.photo-placeholder')
  const frameBefore = await frame.boundingBox()
  await frame.hover()
  await expect(placeholder).toHaveCSS('filter', 'invert(1)')
  expect(await frame.boundingBox()).toEqual(frameBefore)
  await expect(page.locator('.film-caption h3')).toHaveText(memories[0]!.title)
  await expect(page.locator('.memory-caption h3')).toHaveText(memories[1]!.title)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(placeholder).toHaveCSS('transform', 'none')
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect(page.locator('.photo-placeholder')).toHaveCount(0)
  await unlock(page)
  await expect(film).toHaveCSS('--film-pull', '0px')
  await expect(page.locator('.memory-caption h3')).toHaveText(memories[0]!.title)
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

test('ARIA references remain readable across role locators and full accessibility audits', async ({
  page,
}) => {
  await page.goto('./')
  await unlock(page)
  const opening = page.getByRole('region', { name: 'Before anything else, thank you.' })
  await expect(opening).toHaveCount(1)
  expect(
    await page.evaluate(() =>
      document
        .querySelector('.opening-chapter')!
        .ariaLabelledByElements?.map((element) => element.id),
    ),
  ).toEqual(['thanks'])
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await expect(opening).toHaveCount(1)
  await page.getByRole('button', { name: 'Close this place' }).click()
  await expect(page.getByLabel('Your passphrase', { exact: true })).toBeVisible()
})

test('automated accessibility checks locked and unlocked', async ({ page }) => {
  await page.goto('./')
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([])
  await unlock(page)
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([])
  await page.getByRole('button', { name: /^Sway color note 1 / }).click()
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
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
    await page
      .getByRole('img', { name: /Synthetic geometric illustration 1/ })
      .evaluate((image) => (image as HTMLImageElement).decode())
    await page.screenshot({ path: `reports/gallery-${width}.png` })
    await page.locator('.film-roll').scrollIntoViewIfNeeded()
    await page.getByRole('region', { name: 'Film photographs' }).focus()
    await page.keyboard.press('Home')
    await page.locator('.film-roll').screenshot({ path: `reports/film-rolled-${width}.png` })
    await page.getByRole('region', { name: 'Film photographs' }).focus()
    await page.keyboard.press(width < 600 ? 'ArrowRight' : 'End')
    await expect(page.locator('.film-frame img').first()).toBeVisible()
    await page.locator('.film-roll').screenshot({ path: `reports/film-${width}.png` })
    const filmPhoto = page.getByRole('button', { name: 'Show negative of Film study 1' })
    await filmPhoto.click()
    await expect(filmPhoto.locator('..').locator('img')).toHaveCSS('filter', 'invert(1)')
    await page.locator('.film-roll').screenshot({ path: `reports/film-negative-${width}.png` })
    await filmPhoto.click()
    await page.mouse.move(0, 0)
    await page.getByRole('region', { name: 'Film photographs' }).focus()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.locator('.photo-stage').screenshot({ path: `reports/spring-deck-${width}.png` })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('link', { name: '03 The colors you brought' }).click()
    await page.locator('.colors-chapter').screenshot({ path: `reports/colors-${width}.png` })
  }
})
