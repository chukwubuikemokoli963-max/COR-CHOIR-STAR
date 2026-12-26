import { expect, test } from '@playwright/test'

test('signed-out and offline visitors cannot open the member shell', async ({ page, context }) => {
  await page.goto('/more/members')
  await expect(page).toHaveURL('/sign-in')
  await page.goto('/more/administration')
  await expect(page).toHaveURL('/sign-in')
  await page.goto('/music')
  await expect(page).toHaveURL('/sign-in')
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeDisabled()
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await context.setOffline(true)
  await page.goto('/home')
  await expect(page).toHaveURL('/sign-in')
  await page.getByText('Forgot password?').click()
  await expect(page.getByRole('heading')).toHaveText('Reset password')
})
