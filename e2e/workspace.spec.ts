import { expect, test } from '@playwright/test'
import { solutions } from './solutions'

test('room map, locked exits, accessible list and history', async ({ page }) => {
  await page.goto('/room/warden')
  await expect(page).toHaveURL(/\/rooms$/)
  await expect(page.getByTestId('demo-steam-badge')).toContainText('Free Browser Demo · 7 Rooms')
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await page.getByRole('button', { name: /Room 2:/ }).click()
  await expect(page.getByRole('dialog')).toContainText('to unlock')
  await page.keyboard.press('Escape')
  await page.getByTestId('continue-quest-btn').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The First Gate')
  await page.goBack()
  await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('step, resume, debug, save a draft and rerun with the keyboard', async ({ page }) => {
  await page.goto('/room/first-gate')
  await page.getByRole('button', { name: 'Step', exact: true }).click()
  await expect(page.getByTestId('hero')).toHaveAttribute('data-position', '3,4')
  await page.getByRole('button', { name: /Resume/ }).click()
  await expect(page.getByTestId('feedback')).toContainText('out of reach')
  await expect(page.locator('.fault-line')).toHaveText('openDoor();')
  const editor = page.getByTestId('code-editor')
  await editor.fill(solutions[0])
  await page.reload()
  await expect(editor).toContainText('right')
  await page.getByRole('button', { name: 'Reset code' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Fullscreen editor' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Fullscreen editor' })).toBeVisible()
  await editor.press('Control+Enter')
  await expect(page.getByTestId('quest-victory-banner')).toContainText('+100 XP')
  await page.goto('/')
  await expect(page.getByTestId('landing-hero')).toBeVisible()
  await expect(page.getByTestId('landing-enter')).toHaveText('Play now')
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
    const brandText = page.locator('.shell nav a.brand > span')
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
