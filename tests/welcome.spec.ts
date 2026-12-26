import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

test('welcome displays the original artwork and links to both account routes', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'COR CHOIR' })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  const image = page.getByRole('img', { name: 'Chapel of Redemption Choir logo' })
  await expect(image).toBeVisible()
  const url = await image.evaluate(el => (el as HTMLImageElement).currentSrc)
  const response = await page.request.get(url)
  expect((await response.body()).equals(readFileSync('src/assets/cor-logo.jpg'))).toBe(true)
  for (const [link, path, heading] of [
    ['Get Started', '/register', 'Register'],
    ['Sign in', '/sign-in', 'Welcome back'],
  ] as const) {
    await page.getByRole('link', { name: link }).click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    await expect(page.locator('main')).toBeFocused()
    await page.getByRole('link', { name: 'Back to welcome' }).click()
    await expect(page).toHaveURL('/')
  }
})

test('welcome and account routes work offline on a compact screen', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('img')).toHaveJSProperty('naturalWidth', 720)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Get Started' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.reload()
  await expect(page.getByRole('heading')).toHaveText('Register')
  await page.goto('/sign-in')
  await expect(page.getByRole('heading')).toHaveText('Welcome back')
})
