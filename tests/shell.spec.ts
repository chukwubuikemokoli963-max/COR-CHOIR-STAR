import { expect, test } from '@playwright/test'

test('shell links, selected route and recovery from unknown paths', async ({ page }) => {
  await page.goto('/home')
  const nav = page.getByRole('navigation')
  await expect(nav.getByRole('link')).toHaveCount(5)
  await expect(page.locator('h1')).toContainText('Redemption Choir')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  for (const name of ['Rehearsals', 'Music', 'Events', 'More']) {
    const link = nav.getByRole('link', { name })
    await link.click()
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('h1')).toHaveText(name)
    await expect(page.locator('main')).toBeFocused()
  }
  await page.goto('/missing')
  await page.getByText('Back to home').click()
  await expect(page).toHaveURL('/home')
})

test('installed shell can reload a known route offline', async ({ page, context }) => {
  await page.goto('/music')
  await expect(page.locator('h1')).toHaveText('Music')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Music')
  await page.getByRole('navigation').getByText('Home').click()
  await expect(page.locator('h1')).toContainText('Redemption Choir')
})
