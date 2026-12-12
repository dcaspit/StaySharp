import { expect, test, type Page } from '@playwright/test'

const FORMATS = [
  { label: 'A–D choice', kind: 'mcq' },
  { label: 'Tap the line', kind: 'tap-line' },
  { label: 'Review the diff', kind: 'review-diff' },
] as const

/** Answers the current question with a tap or click, whatever its format. */
async function answer(page: Page) {
  if (await page.locator('.tap-line').count()) {
    await page.locator('.tap-line').nth(1).click()
    await page.getByRole('button', { name: /^Submit line \d+$/ }).first().click()
  } else if (await page.locator('.approve-card').count()) {
    await page.locator('.approve-card').click()
  } else {
    await page.locator('.choice').first().click()
  }
}

async function next(page: Page) {
  await page.getByRole('button', { name: /^(Next question|See the recap)/ }).first().click()
}

for (const format of FORMATS) {
  test(`practice: ${format.label} answers, reveals, and reaches the recap`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(String(error)))
    await page.goto('/practice')
    await page.getByRole('button', { name: format.label }).click()
    await page.getByRole('button', { name: 'Start 5-question session' }).click()
    await expect(page).toHaveURL(/\/session\/ses_/)
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()

    for (let index = 0; index < 5; index += 1) {
      await answer(page)
      // Graded: the right choice or line is marked.
      await expect(page.locator('.choice[data-state="correct"], .approve-card[data-state="correct"], .flag-card[data-state="correct"], .tap-line[data-state="correct"]').first()).toBeVisible()
      // The reveal: the lines that explain the answer are on screen without dismissing anything.
      const reveal = page.locator('.code-row.is-hot, .tap-line[data-state="correct"]').first()
      await expect(reveal).toBeInViewport()
      await next(page)
    }

    await expect(page).toHaveURL(/\/recap\/ses_/)
    await expect(page.getByRole('heading', { name: 'Your answers' })).toBeVisible()
    expect(errors).toEqual([])
  })
}

test("daily: today's set resumes after a reload and shows the result afterwards", async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/MorningDiff #\d+ · 5 questions/)).toBeVisible()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page).toHaveURL(/\/session\/ses_/)

  await answer(page)
  await next(page)
  await answer(page)
  await page.reload()
  await expect(page.getByText(/MorningDiff #\d+ · 3 of 5/)).toBeVisible()

  for (let index = 2; index < 5; index += 1) {
    await answer(page)
    await next(page)
  }
  await expect(page).toHaveURL(/\/recap\/ses_/)
  await expect(page.getByText(/MorningDiff #\d+ · \d\/5 · [■□ ]+/)).toBeVisible()

  await page.goto('/')
  await expect(page.getByRole('button', { name: 'See your recap' })).toBeVisible()
  await expect(page.getByText(/next set in/)).toBeVisible()
  await expect(page.getByRole('heading', { name: /Free every day/ })).toHaveCount(0)
})

test('back and forward keep the session', async ({ page }) => {
  await page.goto('/practice')
  await page.getByRole('button', { name: 'Start 5-question session' }).click()
  await answer(page)
  await next(page)
  await page.goBack()
  await expect(page).toHaveURL(/\/practice$/)
  await page.goForward()
  await expect(page.getByText('Question 2 of 5')).toBeVisible()
})
