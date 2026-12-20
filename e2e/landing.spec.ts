import { expect, test, type Page } from '@playwright/test'

async function openSection(page: Page, name: string) {
  const link = page.getByRole('link', { name, exact: true }).first()
  if (!(await link.isVisible())) await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name, exact: true }).last().click()
}

test('landing hero, demo, pricing, auth, and dungeon entry', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('landing-hero')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Stay sharp')
  await expect(page.getByTestId('landing-enter')).toHaveText('Start as Guest')
  await expect(page.getByTestId('landing-github')).toHaveText('Sign in with GitHub')

  await openSection(page, 'Demo')
  await expect(page.getByTestId('demo-run-btn')).toBeVisible()
  await page.getByTestId('demo-run-btn').click()
  await expect(page.getByTestId('hero')).toHaveAttribute('data-position', '6,4', { timeout: 8000 })
  await expect(page.getByTestId('demo-victory')).toContainText('Gate opened', { timeout: 8000 })
  await expect(page.getByTestId('demo-step-counter')).toContainText('Step')

  await openSection(page, 'Editions')
  await expect(page.getByTestId('price-guild')).toContainText('$79')
  await expect(page.getByTestId('pricing-annual')).toContainText('Annual')
  await expect(page.locator('#pricing')).toContainText('Dungeons 1–3')
  await expect(page.locator('#pricing')).toContainText('21 rooms')
  await expect(page.locator('#pricing')).toContainText('Guild Pass')
  await expect(page.locator('#pricing')).not.toContainText('Steam')

  await openSection(page, 'Sign in')
  await page.getByTestId('auth-tab-signin').click()
  await expect(page.getByTestId('auth-tab-signin')).toHaveAttribute('aria-selected', 'true')
  await page.getByTestId('auth-tab-signup').click()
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
  await expect(page).toHaveURL(/\/rooms$/)
  await expect(page.getByRole('heading', { name: 'Campaign map' })).toBeVisible()
  const guestCookies = await page.context().cookies()
  expect(guestCookies.some((cookie) => cookie.name === 'devrealm_guest_id' && cookie.value)).toBe(true)
})

test('start as guest sets identity, continue as guest returns, and github cta stays honest', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('landing-enter')).toHaveText('Start as Guest')
  await page.getByTestId('landing-github').click()
  await expect(page.getByTestId('landing-github-note')).toContainText('cloud configuration')
  await page.getByTestId('landing-enter').click()
  await expect(page).toHaveURL(/\/rooms$/)
  expect((await page.context().cookies()).some((cookie) => cookie.name === 'devrealm_guest_id')).toBe(true)
  await page.goto('/settings')
  await page.getByTestId('settings-exit-landing-btn').click()
  await expect(page.getByTestId('guest-exit-confirm')).toBeVisible()
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await expect(page).toHaveURL(/\/settings$/)
  await page.getByTestId('settings-exit-landing-btn').click()
  await page.getByTestId('guest-exit-confirm-leave').click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByTestId('landing-enter')).toHaveText('Continue as Guest')
})

test('landing layout integrity: full-height sections, no demo control overlap, and auth reveal', async ({
  page,
  isMobile,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('demo-run-btn')).toBeVisible()

  // Desktop hero / demo / dungeon bands fill the viewport; Editions and Account size to content
  if (!isMobile) {
    const vh = page.viewportSize()!.height
    for (const selector of ['.landing-hero', '#demo', '#dungeon']) {
      const box = await page.locator(selector).boundingBox()
      expect(box, `${selector} boundingBox`).not.toBeNull()
      expect(box!.height, `${selector} height`).toBeGreaterThanOrEqual(vh - 160)
    }
    for (const selector of ['#pricing', '#auth']) {
      const box = await page.locator(selector).boundingBox()
      expect(box, `${selector} boundingBox`).not.toBeNull()
      expect(box!.height, `${selector} height`).toBeLessThan(vh - 40)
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
