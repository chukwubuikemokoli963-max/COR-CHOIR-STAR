import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'
import { randomUUID } from 'node:crypto'

const projectId = 'demo-cor-choir'
const authBase = 'http://127.0.0.1:9099'
let env: RulesTestEnvironment

test.beforeAll(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080'
      || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
    throw new Error('Local emulators required')
  }
  env = await initializeTestEnvironment({ projectId })
})
test.afterAll(async () => { await env?.cleanup() })

async function fixture(request: APIRequestContext) {
  const email = randomUUID() + '@example.test'
  const password = randomUUID()
  const result = await request.post(authBase + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-only', {
    data: { email, password, returnSecureToken: true },
  })
  expect(result.ok()).toBeTruthy()
  const { localId } = await result.json()
  const status = (value: string, role = 'member') => env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'accountStatus', localId), { status: value, role })
  })
  return { email, password, status }
}

async function login(page: Page, account: { email: string; password: string }) {
  await page.goto('/sign-in')
  await page.getByLabel('Email address').fill(account.email)
  await page.getByLabel('Password', { exact: true }).fill(account.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('shell links, session reload, unknown paths and logout', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  await login(page, member)
  await expect(page).toHaveURL('/home')
  await page.reload()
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
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/sign-in')
  await page.goto('/home')
  await expect(page).toHaveURL('/sign-in')
})

test('membership approval and revocation update an open tab', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('pending')
  await login(page, member)
  const title = page.getByRole('heading', { level: 1 })
  await expect(title).toHaveText('Awaiting approval')
  await member.status('active')
  await expect(page).toHaveURL('/home')
  await member.status('suspended')
  await expect(title).toHaveText('Account suspended')
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await member.status('deactivated')
  await expect(title).toHaveText('Account deactivated')
  await member.status('invalid')
  await expect(title).toHaveText('Unable to verify access')
  await page.getByText('Sign out').click()
  await expect(page).toHaveURL('/sign-in')
})

test('validates fields, toggles visibility and requests a reset without revealing membership', async ({ page, request }) => {
  const member = await fixture(request)
  await page.goto('/sign-in')
  const email = page.getByLabel('Email address')
  const password = page.getByLabel('Password', { exact: true })
  const submit = page.getByRole('button', { name: 'Sign in' })
  await submit.click()
  await expect(email).toBeFocused()
  await expect(email).toHaveAccessibleDescription('Enter a valid email address.')
  await email.fill(member.email)
  await submit.click()
  await expect(password).toBeFocused()
  await page.getByLabel('Show password').click()
  await expect(password).toHaveAttribute('type', 'text')
  await page.getByLabel('Hide password').click()
  await expect(password).toHaveAttribute('type', 'password')
  await page.getByText('Forgot password?').click()
  for (const address of [member.email, randomUUID() + '@example.test']) {
    await email.fill(address)
    await page.getByRole('button', { name: 'Send reset link' }).click()
    await expect(page.getByRole('status')).toContainText('If your email is registered')
    await page.reload()
  }
  const response = await request.get(authBase + '/emulator/v1/projects/' + projectId + '/oobCodes')
  const { oobCodes } = await response.json()
  expect(oobCodes.some((item: { email: string }) => item.email === member.email)).toBe(true)
})

test('simulated Google login without a status document cannot enter the shell', async ({ page }) => {
  await page.goto('/sign-in')
  const opening = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  const popup = await opening
  await popup.waitForLoadState('load')
  await popup.locator('#add-account-button button').click()
  await popup.locator('#autogen-button').click()
  await popup.locator('button[type=submit]').click()
  await expect(page.getByRole('heading')).toHaveText('No membership found')
  await expect(page.getByRole('navigation')).toHaveCount(0)
})

async function createAccount(page: Page, email: string) {
  const password = randomUUID()
  await page.goto('/register')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Continue' }).click()
}

for (const action of ['Approve', 'Reject'] as const) {
  test(`registration and live administrator decision — ${action}`, async ({ page, browser, request }) => {
    test.setTimeout(60000)
    const admin = await fixture(request)
    await admin.status('active', 'administrator')
    const email = randomUUID() + '@example.test'
    await createAccount(page, email)
    await expect(page.getByRole('heading', { name: 'Choir profile' })).toBeVisible()
    await page.getByLabel('Full name').fill('Test Singer')
    await page.getByLabel('Alto').check()
    const consent = page.getByRole('checkbox')
    await expect(consent).not.toBeChecked()
    const submit = page.getByRole('button', { name: 'Submit for approval' })
    await submit.click()
    await expect(consent).toBeFocused()
    await consent.check()
    await submit.click()
    await expect(page.getByRole('heading')).toHaveText('Awaiting approval')
    await page.goto('/register')
    await expect(page).toHaveURL('/account-status')

    const reviewer = await browser.newPage()
    try {
      await login(reviewer, admin)
      await reviewer.getByRole('link', { name: 'More' }).click()
      const row = reviewer.getByRole('listitem').filter({ hasText: email })
      await expect(row).toContainText('Test Singer')
      await expect(row).toContainText('Alto')
      await row.getByRole('button', { name: action }).click()
      await row.getByRole('button', { name: 'Cancel' }).click()
      await expect(page.getByRole('heading')).toHaveText('Awaiting approval')
      await row.getByRole('button', { name: action }).click()
      await row.getByRole('button', { name: /Confirm/ }).click()
      await expect(row).toHaveCount(0)
      if (action === 'Approve') {
        await expect(page).toHaveURL('/home')
        await page.getByRole('link', { name: 'More' }).click()
        await expect(page.getByRole('heading')).toHaveText('More')
        await expect(page.getByText('Membership requests')).toHaveCount(0)
      } else {
        await expect(page.getByRole('heading')).toHaveText('Registration declined')
        await page.goto('/home')
        await expect(page).toHaveURL('/account-status')
      }
    } finally {
      await reviewer.close()
    }
  })
}

test('an existing email cannot register twice and an unfinished profile can resume', async ({ page, request }) => {
  const member = await fixture(request)
  await createAccount(page, member.email.toUpperCase())
  await expect(page.getByRole('alert')).toContainText('If you already registered')
  await login(page, member)
  await page.getByRole('link', { name: 'Complete registration' }).click()
  await expect(page.getByRole('heading')).toHaveText('Choir profile')
  await expect(page.getByText(member.email)).toBeVisible()
})
