import { expect, test } from '@playwright/test'
import { solutions } from './solutions'

test('room map, locked exits, accessible list and history', async ({ page }) => {
  await page.goto('/room/warden')
  await expect(page).toHaveURL(/\/rooms$/)
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await page.getByRole('button', { name: /Room 2:/ }).click()
  await expect(page.getByRole('dialog')).toContainText('to unlock')
  await page.keyboard.press('Escape')
  await page.getByTestId('continue-quest-btn').click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('The First Gate')
  await page.goBack()
  await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('step, resume, debug, save a draft and rerun with the keyboard', async ({ page }) => {
  await page.goto('/room/first-gate')
  await expect(page.getByTestId('hero')).toBeVisible()
  await expect(page.getByTestId('hero-window')).toHaveCount(0)
  await page.keyboard.press('e')
  await expect(page.getByTestId('hero-window')).toBeVisible()
  await expect(page.getByTestId('code-editor')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('hero-window')).toHaveCount(0)
  await page.keyboard.press('.')
  await expect(page.getByTestId('run-trace')).toBeVisible()
  await expect(page.getByTestId('hero')).toHaveAttribute('data-position', '3,4')
  await page.getByTestId('run-trace').getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByTestId('feedback')).toContainText('out of reach')
  await page.keyboard.press('e')
  await expect(page.locator('.fault-line')).toHaveText('openDoor();')
  const editor = page.getByTestId('code-editor')
  await editor.fill(solutions[0])
  await page.reload()
  await expect(page.getByTestId('hero')).toBeVisible()
  await page.keyboard.press('e')
  await expect(page.getByTestId('code-editor')).toContainText('right')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('hero-window')).toHaveCount(0)
  await page.keyboard.press('e')
  await page.getByTestId('code-editor').press('Control+Enter')
  await expect(page.getByTestId('run-trace')).toBeVisible()
  await expect(page.getByTestId('quest-victory-banner')).toContainText('+100 XP')
  await page.goto('/')
  await expect(page.getByTestId('landing-hero')).toBeVisible()
  await expect(page.getByTestId('landing-enter')).toHaveText('Continue as Guest')
})

test('equipment, potion and old campaign isolation', async ({ page }) => {
  await page.goto('/character')
  await page.evaluate(() => localStorage.setItem('devrealm.save.v1', 'old campaign'))
  await page.getByTestId('equip-slot-weapon').click()
  await page.getByRole('button', { name: 'Unequip' }).click()
  await expect(page.getByTestId('char-mp')).toHaveText('60 / 60')
  await page.getByTestId('equip-slot-weapon').click()
  await page.getByRole('button', { name: 'Equip item' }).click()
  await expect(page.getByTestId('char-mp')).toHaveText('65 / 65')
  await page.getByTestId('nav-inventory-btn').click()
  await page.getByRole('button', { name: 'Activate potion' }).click()
  await page.goto('/room/first-gate')
  await expect(page.getByTestId('hero')).toBeVisible()
  await page.keyboard.press('e')
  await page.getByTestId('code-editor').fill(solutions[0])
  await page.getByTestId('run-code-btn').click()
  await expect(page.getByTestId('quest-victory-banner')).toContainText('+200 XP')
  expect(await page.evaluate(() => localStorage.getItem('devrealm.save.v1'))).toBe('old campaign')
})

test('character page shows visual item tiles with hover stat tooltips and live preview', async ({
  page,
  isMobile,
}) => {
  await page.goto('/character')
  await expect(page.getByTestId('gear-bag-grid')).toBeVisible()
  await expect(page.getByTestId('bag-item-eq-head-crown')).toBeVisible()

  if (!isMobile) {
    // Sidebar DevRealm brand renders on a single line and collapses cleanly into the mini rail
    const brandText = page.locator('.shell nav .brand > span')
    await expect(brandText).toBeVisible()
    const brandBox = await brandText.boundingBox()
    expect(brandBox).not.toBeNull()
    expect(brandBox!.height).toBeLessThanOrEqual(36)

    await page.getByRole('button', { name: 'Collapse navigation' }).click()
    await expect(brandText).toBeHidden()
    await page.getByRole('button', { name: 'Expand navigation' }).click()
    await expect(brandText).toBeVisible()

    // Hovering equipped weapon slot reveals RPG tooltip with exact stats
    await page.getByTestId('equip-slot-weapon').hover()
    const weaponTip = page.getByTestId('slot-tooltip-weapon')
    await expect(weaponTip).toBeVisible()
    await expect(weaponTip).toContainText('Wooden Stylus')
    await expect(weaponTip).toContainText('+2')
    await expect(weaponTip).toContainText('+5')

    // Hovering locked legendary Crown reveals its stats, unlock quest, and live power delta
    await page.getByTestId('bag-item-eq-head-crown').hover()
    const crownTip = page.getByTestId('item-tooltip-eq-head-crown')
    await expect(crownTip).toBeVisible()
    await expect(crownTip).toContainText('Crown of Escape')
    await expect(crownTip).toContainText('+80')
    await expect(crownTip).toContainText('Unlock: The Last Warden')
  } else {
    // On mobile, tapping a tile reveals the selected item inspector bar with stats
    await page.getByTestId('bag-item-eq-head-crown').click()
    await expect(page.getByTestId('selected-item-bar')).toContainText('Crown of Escape')
    await expect(page.getByTestId('selected-item-bar')).toContainText('+80 HP')
  }
})

test('guest warning stays visible and brand click does not leave the game', async ({
  page,
  isMobile,
}) => {
  await page.goto('/rooms')
  await expect(page.getByTestId('guest-progress-warning')).toBeVisible()
  await expect(page.getByTestId('guest-progress-warning')).toContainText('lost')
  await expect(page.getByTestId('guest-signup-btn')).toHaveText('Sign up to save progress')
  expect((await page.context().cookies()).some((cookie) => cookie.name === 'devrealm_guest_id')).toBe(true)
  if (!isMobile) {
    await page.locator('.shell nav .brand').click()
    await expect(page).toHaveURL(/\/rooms$/)
  }
  await page.getByTestId('guest-signup-btn').click()
  await expect(page.getByTestId('guest-progress-warning')).toContainText('cloud configuration')
  await page.goto('/settings')
  await expect(page.getByTestId('guest-progress-warning').first()).toBeVisible()
  await expect(page.getByTestId('settings-exit-landing-btn')).toHaveText('Exit to landing page')
})

test('locked dungeon tracks open the Guild Pass conversion popup immediately', async ({ page }) => {
  await page.goto('/rooms')
  await page.getByTestId('journey-dungeon-4').click()
  const paywall = page.getByTestId('full-edition-paywall')
  await expect(paywall).toBeVisible()
  await expect(paywall).toContainText('Guild Pass')
  await expect(paywall).toContainText('$79/yr')
  await expect(paywall.getByTestId('paywall-upgrade-btn')).toBeVisible()
  await expect(paywall.getByTestId('paywall-github-btn')).toBeVisible()
  await expect(page.locator('input[type="password"], input[autocomplete="cc-number"]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(paywall).toHaveCount(0)
  await page.getByTestId('map-portal-east').click()
  await expect(page.getByTestId('full-edition-paywall')).toBeVisible()
})

test('full-screen room opens hero.ts with E, runs into a trace bar, and ignores WASD hero movement', async ({
  page,
  isMobile,
}) => {
  await page.goto('/room/first-gate')
  const hero = page.getByTestId('hero')
  await expect(hero).toBeVisible()
  await expect(page.getByTestId('hero-window')).toHaveCount(0)
  await expect(page.getByTestId('key-hints')).toBeVisible()
  await expect(page.getByRole('img', { name: /Dungeon/ })).toBeVisible()

  const stage = await page.locator('.dungeon-stage').boundingBox()
  const hud = await page.locator('.shell.playing').boundingBox()
  expect(stage).not.toBeNull()
  expect(hud).not.toBeNull()
  expect(stage!.y).toBeGreaterThanOrEqual(hud!.y + hud!.height - 2)
  expect(stage!.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 2)

  const tile = page.locator('.stage-room .stage-tile').first()
  await expect(tile).toHaveCSS('width', '32px')
  await expect(tile).toHaveCSS('image-rendering', 'pixelated')

  const start = await hero.getAttribute('data-position')
  await page.keyboard.press('d')
  await page.keyboard.press('w')
  await page.keyboard.press('a')
  await page.keyboard.press('s')
  await expect(hero).toHaveAttribute('data-position', start!)

  await page.keyboard.press('e')
  await expect(page.getByTestId('hero-window')).toBeVisible()
  await expect(page.getByTestId('hero-window')).toContainText('hero.ts')
  if (isMobile) {
    await expect(page.locator('.hero-symbols')).toBeVisible()
    await expect(page.getByTestId('code-editor')).toHaveCSS('font-size', '16px')
  } else {
    await expect(page.locator('.hero-symbols')).toBeHidden()
  }
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('hero-window')).toHaveCount(0)

  await page.keyboard.press('e')
  await page.getByTestId('code-editor').fill(solutions[0])
  await page.keyboard.press('Control+Enter')
  await expect(page.getByTestId('hero-window')).toHaveCount(0)
  await expect(page.getByTestId('run-trace')).toBeVisible()
  await expect(page.getByTestId('run-trace')).toContainText('Esc Stop')
  await expect(page.getByTestId('quest-victory-banner')).toContainText('+100 XP')
})
