import { expect, test, type Page } from '@playwright/test'

async function openSection(page: Page, name: string) {
  const link = page.getByRole('link', { name, exact: true }).first()
  if (!(await link.isVisible())) await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name, exact: true }).last().click()
}

test('landing hero, demo, editions, auth, and dungeon entry', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('landing-hero')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Escape the dungeon')
  await expect(page.getByTestId('landing-hero')).toContainText('Free Playable Browser Demo')
  await expect(page.getByTestId('landing-hero')).toContainText('coding roguelite coming to Steam')
  await expect(page.getByTestId('landing-enter')).toHaveText('Play now')

  await openSection(page, 'Demo')
  await expect(page.getByTestId('demo-run-btn')).toBeVisible()
  await page.getByTestId('demo-run-btn').click()
  await expect(page.getByTestId('hero')).toHaveAttribute('data-position', '6,4', { timeout: 8000 })
  await expect(page.getByTestId('demo-victory')).toContainText('Gate opened', { timeout: 8000 })
  await expect(page.getByTestId('demo-step-counter')).toContainText('Step')

  await openSection(page, 'Editions')
  await expect(page.getByTestId('edition-demo')).toContainText('Free Browser Demo')
  await expect(page.getByTestId('price-demo')).toContainText('Free')
  await expect(page.getByTestId('edition-steam')).toContainText('Full Game on Steam')
  await expect(page.getByTestId('price-steam')).toContainText('$19.99')
  await expect(page.getByTestId('edition-steam-status')).toContainText('Steam page coming soon')
  await expect(page.getByRole('button', { name: 'Monthly' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Annual' })).toHaveCount(0)
  await expect(page.getByText('Guild Pro')).toHaveCount(0)
  await expect(page.getByText('Save tier locally')).toHaveCount(0)
  await page.getByTestId('edition-play-now').click()
  await expect(page).toHaveURL(/room\/first-gate$/)
  await page.goto('/')

  await openSection(page, 'Sign in')
  await page.getByTestId('auth-tab-signin').click()
  await expect(page.getByTestId('auth-tab-signin')).toHaveAttribute('aria-selected', 'true')
  await page.getByTestId('auth-tab-signup').click()
  await expect(page.getByRole('group', { name: 'Account plan' })).toHaveCount(0)
  await page.getByTestId('auth-handle').fill('RuneWalker')
  await page.getByTestId('auth-password').fill('dungeon-key')
  await page.getByTestId('auth-confirm').fill('dungeon-key')
  await page.getByTestId('auth-submit').click()
  await expect(page.getByTestId('auth-signed-in')).toContainText('RuneWalker')
  await expect(page.getByTestId('landing-handle')).toHaveText('RuneWalker')
  await page.getByTestId('auth-sign-out').click()
  await page.getByTestId('auth-tab-signin').click()
  await page.getByTestId('auth-handle').fill('RuneWalker')
  await page.getByTestId('auth-password').fill('dungeon-key')
  await page.getByTestId('auth-submit').click()
  await expect(page.getByTestId('auth-signed-in')).toContainText('RuneWalker')

  expect(await page.evaluate(() => localStorage.getItem('devrealm.save.v1'))).toBeNull()
  await page.getByTestId('landing-enter').click()
  await expect(page).toHaveURL(/room\/first-gate$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The First Gate')
})

test('landing layout integrity: content-sized sections, no demo control overlap, and auth reveal', async ({
  page,
  isMobile,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('demo-run-btn')).toBeVisible()

  // Editions and local-handle sections size to their content instead of forcing a tall empty band
  if (!isMobile) {
    const vh = page.viewportSize()!.height
    for (const selector of ['#editions', '#auth']) {
      const box = await page.locator(selector).boundingBox()
      expect(box, `${selector} boundingBox`).not.toBeNull()
      await expect(page.locator(selector)).toHaveCSS('min-height', '0px')
      expect(box!.height, `${selector} height`).toBeLessThan(vh)
    }
  }

  // Demo controls must sit cleanly below the editor (never overlapping toolbar/presets on mobile)
  const editorBox = await page.locator('.demo-editor').boundingBox()
  const controlsBox = await page.locator('.demo-controls').boundingBox()
  expect(editorBox).not.toBeNull()
  expect(controlsBox).not.toBeNull()
  expect(controlsBox!.y).toBeGreaterThanOrEqual(editorBox!.y + editorBox!.height - 2)

  // Scrolling to #auth must reveal the Account card at full opacity on desktop and phone
  await page.locator('#auth').scrollIntoViewIfNeeded()
  await expect(page.getByTestId('auth-submit')).toBeVisible()
  await expect(page.locator('#auth')).toHaveCSS('opacity', '1')
})

test('hero diorama stays still on hover and loops live interpreter motion', async ({
  page,
  isMobile,
}) => {
  await page.goto('/')
  const frame = page.locator('.diorama-frame')
  await expect(frame).toBeVisible()

  // Hovering the showcase must not tilt or move the frame
  const before = await frame.boundingBox()
  if (!isMobile) {
    await frame.hover({ position: { x: 40, y: 40 } })
    await page.waitForTimeout(150)
  }
  const after = await frame.boundingBox()
  expect(after).toEqual(before)

  // Live interpreter loop advances the hero across the gauntlet
  const hero = page.getByTestId('diorama-hero')
  const startPos = await hero.getAttribute('data-position')
  await expect
    .poll(() => hero.getAttribute('data-position'), { timeout: 4000 })
    .not.toBe(startPos)

  // Track progression animation waits until scrolled into view, then advances through rooms
  const trackHero = page.getByTestId('track-hero')
  await page.locator('#dungeon').scrollIntoViewIfNeeded()
  const startStage = await trackHero.getAttribute('data-stage')
  await expect
    .poll(() => trackHero.getAttribute('data-stage'), { timeout: 4000 })
    .not.toBe(startStage)

  // On mobile, the top-bar menu button is aligned flush to the right
  if (isMobile) {
    const menuBtn = page.getByRole('button', { name: 'Open menu' })
    const box = await menuBtn.boundingBox()
    const vw = page.viewportSize()!.width
    expect(box).not.toBeNull()
    expect(vw - (box!.x + box!.width)).toBeLessThanOrEqual(24)
  }
})
