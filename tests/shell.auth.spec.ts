import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
import { testPDF, silence } from './sampleMedia'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc, writeBatch } from 'firebase/firestore'
import { randomUUID } from 'node:crypto'

const projectId = 'demo-cor-choir'
const authBase = 'http://127.0.0.1:9099'
let env: RulesTestEnvironment

test.beforeAll(async () => {
  if (test.info().config.workers !== 1 || process.env.COR_EPHEMERAL_TESTS !== 'true') {
    throw new Error('Use npm run test:rules with one worker per disposable emulator')
  }
  if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080'
      || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
    throw new Error('Local emulators required')
  }
  env = await initializeTestEnvironment({ projectId })
})
// Only the throwaway demo project started by emulators:exec passes the above guards.
test.beforeEach(async () => { await env.clearFirestore() })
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
  return { email, password, status, uid: localId }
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
    await expect(page.locator('h1')).toHaveText(name === 'Music' ? 'Music library' : name)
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
  const unknown = randomUUID() + '@example.test'
  for (const address of [member.email, unknown]) {
    await expect(page).toHaveURL('/reset-password')
    await expect(page.getByRole('heading', { name: 'Reset password' })).toBeVisible()
    const recipient = page.getByLabel('Email address')
    await recipient.fill(address)
    await expect(recipient).toHaveValue(address)
    await page.getByRole('button', { name: 'Send reset link' }).click()
    await expect(page.getByRole('status')).toContainText('If your email is registered')
    await page.reload()
  }
  const response = await request.get(authBase + '/emulator/v1/projects/' + projectId + '/oobCodes')
  expect(response.ok()).toBe(true)
  const { oobCodes }: { oobCodes: { email: string; requestType: string }[] } = await response.json()
  // Assert on counts only so the emulator's private reset URLs never enter failure output.
  expect(oobCodes.filter(item => item.email === member.email && item.requestType === 'PASSWORD_RESET').length).toBe(1)
  expect(oobCodes.filter(item => item.email === unknown).length).toBe(0)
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
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No membership found')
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
    const singer = 'Test Singer ' + email.slice(0, 8)
    await page.getByLabel('Full name').fill(singer)
    await page.getByLabel('Alto').check()
    const consent = page.getByRole('checkbox', { name: /I agree/ })
    await expect(consent).not.toBeChecked()
    const submit = page.getByRole('button', { name: 'Submit for approval' })
    await submit.click()
    await expect(consent).toBeFocused()
    const listing = page.getByRole('checkbox', { name: /List my name/ })
    await expect(listing).not.toBeChecked()
    await listing.check()
    await consent.check()
    await submit.click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Awaiting approval')
    await page.goto('/register')
    await expect(page).toHaveURL('/account-status')

    const reviewer = await browser.newPage()
    try {
      await login(reviewer, admin)
      await reviewer.getByRole('link', { name: 'More' }).click()
      await expect(reviewer.getByText(email)).toHaveCount(0)
      await reviewer.getByRole('link', { name: 'Administration' }).click()
      const row = reviewer.getByRole('listitem').filter({ hasText: email })
      await expect(row).toContainText('Test Singer')
      await expect(row).toContainText('Alto')
      await row.getByRole('button', { name: action }).click()
      await row.getByRole('button', { name: 'Cancel' }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Awaiting approval')
      await row.getByRole('button', { name: action }).click()
      const confirm = row.getByRole('button', { name: action === 'Approve' ? 'Confirm approval' : 'Confirm rejection' })
      await expect(confirm).toBeEnabled()
      await confirm.click()
      await expect(row).toHaveCount(0)
      if (action === 'Approve') {
        await expect(page).toHaveURL('/home')
        await page.getByRole('link', { name: 'More' }).click()
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('More')
        await expect(page.getByText('Membership requests')).toHaveCount(0)
        for (const tab of [page, reviewer]) {
          await tab.getByRole('link', { name: 'Members', exact: true }).click()
          await tab.getByRole('searchbox').fill(singer)
          await tab.getByRole('button', { name: 'Show email for ' + singer }).click()
          await expect(tab.getByText(email, { exact: true })).toBeVisible()
          await tab.getByRole('button', { name: 'Hide email for ' + singer }).click()
          await expect(tab.getByText(email, { exact: true })).toHaveCount(0)
        }
        await page.goto('/more/profile')
        await expect(page.getByRole('heading', { name: singer })).toBeVisible()
        await page.getByText('Edit profile').click()
        await page.getByLabel('Full name').fill('Edited ' + singer)
        await page.getByLabel('Voice part').selectOption('Bass')
        await page.getByLabel('Piano').check()
        await page.getByText('Save changes').click()
        await expect(page.getByText('Profile saved.')).toBeVisible()
        await page.reload()
        await expect(page.getByRole('img', { name: 'Piano avatar' })).toBeVisible()
        await page.goto('/more/members')
        await page.getByRole('searchbox').fill('Edited ' + singer)
        await expect(page.getByRole('listitem')).toContainText('Bass')
      } else {
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registration declined')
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
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choir profile')
  await expect(page.getByText(member.email)).toBeVisible()
})

test('directory combines search with SATB filters and stable pages without leaking email', async ({ page, request }) => {
  test.setTimeout(60000)
  const reader = await fixture(request)
  await reader.status('active')
  const prefix = 'Alex ' + randomUUID().slice(0, 6)
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    const batch = writeBatch(db)
    for (let i = 0; i < 14; i++) {
      const id = 'directory-' + prefix + '-' + i
      // Two identically named singers straddle the page boundary.
      const name = prefix + ' ' + String(i === 10 ? 9 : i).padStart(2, '0')
      const voice = i < 11 ? 'Alto' : ['Bass', 'Tenor', 'Soprano'][i - 11]
      batch.set(doc(db, 'directory', id), { name, voice, key: name.toLowerCase() })
      batch.set(doc(db, 'directoryContacts', id), { email: 'hidden@example.test' })
      batch.set(doc(db, 'accountStatus', id), { status: 'active', role: 'member' })
    }
    await batch.commit()
  })
  await login(page, reader)
  await page.getByRole('link', { name: 'More' }).click()
  await page.getByRole('link', { name: 'Members' }).click()
  const search = page.getByRole('searchbox')
  const rows = page.getByRole('listitem')
  await search.fill(' ' + prefix.toUpperCase())
  await expect(rows.first()).toContainText(prefix + ' 00')
  await expect(rows).toHaveCount(10)
  await expect(rows.last()).toContainText(prefix + ' 09')
  await expect(page.getByRole('button', { name: /Show email/ })).toHaveCount(0)
  await expect(page.getByText('hidden@example.test')).toHaveCount(0)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(rows).toHaveCount(4)
  await expect(rows.first()).toContainText(prefix + ' 09')
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled()
  await page.getByRole('button', { name: 'Previous' }).click()
  await expect(rows).toHaveCount(10)
  await page.getByRole('button', { name: 'Alto' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('Alto')
  for (const voice of ['Bass', 'Tenor', 'Soprano']) {
    await page.getByRole('button', { name: voice }).click()
    await expect(rows.first()).toContainText(voice)
    await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled()
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await search.fill('NoSuchSinger')
  await expect(page.getByText('No matching members.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(search).toHaveValue('')
  await expect(page.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  await reader.status('suspended')
  await expect(page).toHaveURL('/account-status')
  await expect(rows).toHaveCount(0)
})

test('home displays the rehearsal, published totals, notice, scripture and shortcuts', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'dashboard/home'), {
      activeMembers: 513, scores: 125, upcomingEvents: 4, refreshedAt: Date.now(),
      rehearsal: { title: 'Sunday preparation', venue: 'Main chapel', startsAt: Date.now() + 86400000 },
      announcement: { title: 'Choir robes', body: 'Bring your robe.' },
      scripture: { reference: 'Psalm 100:1', verse: 'Make a joyful noise unto the LORD, all ye lands.' },
    })
  })
  await login(page, member)
  await expect(page.getByText('Sunday preparation')).toBeVisible()
  await expect(page.getByText('Main chapel')).toBeVisible()
  await expect(page.getByText('Bring your robe.')).toBeVisible()
  await expect(page.getByText('Psalm 100:1')).toBeVisible()
  await expect(page.getByRole('link', { name: /Active members/ })).toContainText('513')
  await expect(page.getByRole('link', { name: /Upcoming events/ })).toContainText('4')
  await expect(page.getByRole('link', { name: /Scores/ })).toContainText('125')
  const links = page.locator('main a')
  await links.first().focus()
  for (let index = 0; index < await links.count(); index++) {
    if (index) await page.keyboard.press('Tab')
    const link = links.nth(index)
    await expect(link).toBeFocused()
    const overlap = await link.evaluate(element => {
      const nav = document.querySelector('nav')!
      const edge = getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().top : innerHeight
      return element.getBoundingClientRect().bottom - edge
    })
    expect(overlap, 'Focused dashboard link should clear navigation').toBeLessThanOrEqual(0)
  }
  await page.getByRole('link', { name: /Next rehearsal/ }).click()
  await expect(page).toHaveURL('/rehearsals')
})

test('music pages, title and category filters, favorites and device status', async ({ page, request }) => {
  test.setTimeout(60000)
  const member = await fixture(request)
  await member.status('active')
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    const batch = writeBatch(db)
    for (let i = 0; i < 13; i++) {
      const title = i === 0 ? 'Autumn Light' : i === 1 ? 'Evening Bells' : 'Morning Song'
      batch.set(doc(db, 'scores', 'score-' + i), {
        scoreId: 'score-' + i, title, key: title.toLowerCase(), composer: 'Test Choir ' + i,
        category: i === 1 ? 'Hymn' : 'Anthem', published: true,
      })
    }
    batch.set(doc(db, 'scores/hidden'), { title: 'A draft', key: 'a draft', category: 'Hymn', published: false })
    await batch.commit()
  })
  await login(page, member)
  await expect(page).toHaveURL('/home')
  await page.evaluate(async uid => {
    const cache = await caches.open('cor-scores-v1-' + uid)
    await cache.put('/offline/scores/score-0', new Response('synthetic test fixture'))
  }, member.uid)
  await page.getByRole('navigation').getByRole('link', { name: 'Music' }).click()
  const rows = page.getByRole('list', { name: 'Scores' }).getByRole('listitem')
  const favorite = page.getByRole('button', { name: 'Favorite Autumn Light' })
  await expect(rows).toHaveCount(10)
  await expect(rows.first()).toContainText('Downloaded')
  await expect(rows.nth(1)).toContainText('Not downloaded')
  await expect(page.getByText('A draft')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await favorite.click()
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(rows).toHaveCount(3)
  await page.getByRole('button', { name: 'Previous' }).click()
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
  const search = page.getByRole('searchbox')
  await search.fill(' MORn')
  await expect(rows.first()).toContainText('Morning Song')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(rows).toHaveCount(1)
  await page.getByLabel('Category').selectOption('Hymn')
  await expect(page.getByText('No matching scores.')).toBeVisible()
  await search.clear()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('Evening Bells')
  await page.reload()
  const saved = page.getByRole('button', { name: 'Favorites', exact: true })
  await saved.click()
  await expect(saved).toHaveAttribute('aria-pressed', 'true')
  await expect(rows).toHaveCount(1)
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
  await favorite.click()
  await expect(page.getByText(/Select a heart/)).toBeVisible()
  await page.getByRole('button', { name: 'All scores' }).click()
  await favorite.click()
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
  const second = page.getByRole('button', { name: 'Favorite Evening Bells' })
  await second.click()
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('list', { name: 'Scores' })).toHaveAttribute('aria-busy', 'false')
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'scores/score-0'), { published: false }, { merge: true })
  })
  await saved.click()
  await expect(rows).toHaveCount(1)
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await expect(favorite).toHaveCount(0)
  await second.click()
  await expect(page.getByText(/Select a heart/)).toBeVisible()
  await page.reload()
  await saved.click()
  await expect(page.getByText(/Select a heart/)).toBeVisible()
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'scores/score-0'), { published: true }, { merge: true })
  })
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/sign-in')
  const other = await fixture(request)
  await other.status('active')
  await login(page, other)
  await page.getByRole('navigation').getByRole('link', { name: 'Music' }).click()
  await expect(favorite).toHaveAttribute('aria-pressed', 'false')
  await expect(rows.first()).toContainText('Not downloaded')
})

async function songFixture() {
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    const batch = writeBatch(db)
    batch.set(doc(db, 'scores/score-0'), {
      published: true, scoreId: 'score-0', key: 'autumn light', title: 'Autumn Light',
      composer: 'Test Choir 0', category: 'Anthem',
    })
    batch.set(doc(db, 'scores/hidden'), { published: false, title: 'A draft' })
    batch.set(doc(db, 'songDetails/score-0'), {
      voicing: 'SATB', arranger: 'Demo arranger', lyrics: 'Sample first line\nSample second line',
      materials: ['PDF', 'Alto', 'Reference'],
    })
    for (const title of ['Past recital', 'Future recital', 'Draft recital', 'Other recital']) {
      batch.set(doc(db, 'events', title), {
        title, venue: 'Demo hall', published: title !== 'Draft recital',
        startsAt: Date.now() + (title === 'Future recital' ? 86400000 : -86400000),
        performedScoreIds: title === 'Other recital' ? ['other'] : ['score-0'],
      })
    }
    await batch.commit()
  })
}

test('opens song details from the library and shows only linked past performances', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  await songFixture()
  await login(page, member)
  await page.getByRole('navigation').getByRole('link', { name: 'Music' }).click()
  await page.getByRole('link', { name: 'Autumn Light' }).click()
  await expect(page).toHaveURL('/music/score-0')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Autumn Light')
  await expect(page.getByText('Arranged by Demo arranger')).toBeVisible()
  await expect(page.getByText(/Sample second line/)).toBeVisible()
  for (const label of ['PDF score', 'Soprano', 'Alto', 'Tenor', 'Bass', 'Reference']) {
    await expect(page.getByText(label, { exact: true })).toBeVisible()
  }
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('listitem')).toContainText('Past recital')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Music library' }).click()
  await expect(page).toHaveURL('/music')
  await page.goto('/music/hidden')
  await expect(page.getByRole('alert')).toContainText('Could not load song details')
})

async function mediaFixture() {
  await songFixture()
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    for (const kind of ['PDF', 'Alto', 'Reference']) {
      await setDoc(doc(db, 'scores/score-0/materials', kind), {
        published: true, offlineAllowed: kind !== 'Reference',
        bytes: kind === 'PDF' ? testPDF() : silence(),
        contentType: kind === 'PDF' ? 'application/pdf' : 'audio/wav',
      })
    }
  })
}

test('views PDFs, plays audio, saves permitted files offline and purges on logout', async ({ page, request, context }) => {
  test.setTimeout(70000)
  const member = await fixture(request)
  await member.status('active')
  await mediaFixture()
  await login(page, member)
  await expect(page).toHaveURL('/home')
  await page.goto('/music/score-0')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(button('View PDF score')).toHaveText('View')
  await expect(button('Listen to Alto')).toHaveText('Listen')
  await button('View PDF score').click()
  await expect(page.getByRole('img', { name: 'Score page 1' })).toBeVisible({ timeout: 20000 })
  await button('Next').click()
  await expect(page.getByRole('img', { name: 'Score page 2' })).toBeVisible()
  await button('Zoom in').click()
  await expect(button('Fit width')).toBeVisible()
  await button('Close PDF score').click()
  await button('Listen to Alto').click()
  const audio = page.getByLabel('Autumn Light · Alto')
  await expect(audio).toHaveJSProperty('controls', true)
  await expect(audio).toHaveJSProperty('duration', 1)
  await audio.evaluate(element => (element as HTMLAudioElement).play())
  await expect(audio).toHaveJSProperty('paused', false)
  await button('Download Reference').click()
  await expect(page.getByText(/online use only/)).toBeVisible()
  await button('Download PDF score').click()
  await expect(page.getByText('Saved for offline use')).toHaveCount(1)
  await button('Download Alto').click()
  await expect(page.getByText('Saved for offline use')).toHaveCount(2)
  await context.setOffline(true)
  await expect(page.getByRole('heading', { name: 'Downloads' })).toBeVisible()
  await button('View PDF score').click()
  await expect(page.getByRole('img', { name: 'Score page 1' })).toBeVisible()
  await button('Listen to Alto').click()
  await expect(audio).toHaveJSProperty('duration', 1)
  await button('Remove Alto').click()
  await expect(button('Listen to Alto')).toHaveCount(0)
  await expect(button('View PDF score')).toBeVisible()
  await context.setOffline(false)
  await page.getByRole('navigation').getByRole('link', { name: 'More' }).click()
  await page.getByRole('link', { name: 'Downloads' }).click()
  await expect(button('View PDF score')).toBeVisible()
  await button('Sign out').click()
  await expect(page).toHaveURL('/sign-in')
  expect(await page.evaluate(uid => caches.has('cor-scores-v1-' + uid), member.uid)).toBe(false)
})

test('reports insufficient device space without saving a partial file', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  await mediaFixture()
  await login(page, member)
  await expect(page).toHaveURL('/home')
  await page.goto('/music/score-0')
  await page.evaluate(() => { navigator.storage.estimate = async () => ({ quota: 100, usage: 99 }) })
  await page.getByRole('button', { name: 'Download Alto' }).click()
  await expect(page.getByRole('alert')).toContainText('Storage is full')
  expect(await page.evaluate(uid => caches.has('cor-scores-v1-' + uid), member.uid)).toBe(false)
})

test('suspension clears downloaded material and closes access', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  await mediaFixture()
  await login(page, member)
  await expect(page).toHaveURL('/home')
  await page.goto('/music/score-0')
  await page.getByRole('button', { name: 'Download Alto' }).click()
  await expect(page.getByText('Saved for offline use')).toBeVisible()
  await page.getByRole('link', { name: 'Music library' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Autumn Light' })).toContainText('Downloaded')
  await member.status('suspended')
  await expect(page.getByRole('heading', { name: 'Account suspended' })).toBeVisible()
  await expect.poll(() => page.evaluate(uid => caches.has('cor-scores-v1-' + uid), member.uid)).toBe(false)
})

test('rehearsals page by date, switch periods and open only published linked songs', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  await songFixture()
  const start = Date.now() + 3600000
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    const batch = writeBatch(db)
    for (let i = 0; i < 11; i++) {
      const id = String(i).padStart(2, '0')
      batch.set(doc(db, 'rehearsals', id), {
        title: 'Practice ' + id, startsAt: start, published: true, venue: 'Main hall',
        scoreIds: i === 0 ? ['withdrawn11', 'score-0', 'score-0', 'missing11'] : [],
      })
    }
    batch.set(doc(db, 'scores/withdrawn11'), { scoreId: 'withdrawn11', published: false, title: 'Draft song' })
    batch.set(doc(db, 'rehearsals/private'), { published: false, title: 'Draft rehearsal', startsAt: start - 1000 })
    batch.set(doc(db, 'rehearsals/recent'), { published: true, title: 'Recent', startsAt: start - 7200000 })
    batch.set(doc(db, 'rehearsals/old'), { published: true, title: 'Older', startsAt: start - 90000000 })
    await batch.commit()
  })
  await login(page, member)
  await page.getByRole('navigation').getByRole('link', { name: 'Rehearsals' }).click()
  const rows = page.getByRole('listitem')
  await expect(rows).toHaveCount(10)
  await expect(rows.first()).toContainText('Practice 00')
  await expect(rows.first()).toContainText('Main hall')
  await expect(rows.first()).toContainText('WAT')
  await expect(rows.first().locator('time')).toHaveAttribute('datetime', new Date(start).toISOString())
  await expect(rows.last()).toContainText('Practice 09')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(rows.first()).toContainText('Practice 10')
  await page.getByRole('button', { name: 'Past' }).click()
  await expect(rows.first()).toContainText('Recent')
  await expect(rows.last()).toContainText('Older')
  await expect(rows).toHaveCount(2)
  await page.getByRole('button', { name: 'Upcoming' }).click()
  await rows.first().getByRole('button', { name: 'Linked music' }).click()
  const links = rows.first().getByRole('link').filter({ hasNotText: 'Practice 00' })
  await expect(links).toHaveCount(1)
  await expect(links).toHaveText('Autumn Light')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await links.click()
  await expect(page).toHaveURL('/music/score-0')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Autumn Light')
})

test('rehearsal details show a schedule, notes and authorized practice controls', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  await mediaFixture()
  const start = Date.now() + 600000
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'rehearsals/plan12'), {
      published: true, title: 'Sectional practice', venue: 'Choir room', startsAt: start,
      scoreIds: ['unavailable', 'score-0'],
    })
    await setDoc(doc(db, 'rehearsalDetails/plan12'), {
      schedule: [{ title: 'Full choir', startsAt: start + 900000 }, { title: 'Warm up', startsAt: start }],
      notes: 'Bring your folder.',
    })
  })
  await login(page, member)
  await page.getByRole('navigation').getByRole('link', { name: 'Rehearsals' }).click()
  await page.getByRole('link', { name: 'Sectional practice' }).click()
  await expect(page).toHaveURL('/rehearsals/plan12')
  await expect(page.getByRole('listitem').first()).toContainText('Warm up')
  await expect(page.getByText('Bring your folder.')).toBeVisible()
  await page.getByRole('button', { name: 'Open Practice Materials' }).click()
  await expect(page.getByRole('option')).toHaveCount(1)
  await page.getByRole('button', { name: 'Listen to Alto', exact: true }).click()
  await expect(page.getByLabel('Autumn Light · Alto')).toHaveJSProperty('duration', 1)
  await page.getByRole('button', { name: 'Close Practice Materials' }).click()
  await expect(page.locator('audio')).toHaveCount(0)
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'rehearsals/plan12'), { published: false }, { merge: true })
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Could not load rehearsal details')
})

test('events filter by period, type and Lagos month before paging', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  const start = Date.UTC(2098, 11, 31, 23)
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    const batch = writeBatch(db)
    for (let index = 0; index < 10; index++) {
      const name = 'Winter concert ' + index
      batch.set(doc(db, 'events', name), {
        published: true, title: name, startsAt: start, venue: 'Recital hall', type: 'Concert',
      })
    }
    batch.set(doc(db, 'events/december13'), {
      published: true, title: 'December concert', startsAt: start - 1, type: 'Concert',
    })
    batch.set(doc(db, 'events/draft13'), { published: false, title: 'Draft', type: 'Concert', startsAt: start })
    batch.set(doc(db, 'events/service13'), { published: true, title: 'Service', type: 'Service', startsAt: start })
    batch.set(doc(db, 'events/archive13'), {
      published: true, title: 'Archive concert', type: 'Concert', startsAt: Date.UTC(1999, 5, 8),
    })
    await batch.commit()
  })
  await login(page, member)
  await page.getByRole('navigation').getByRole('link', { name: 'Events' }).click()
  const month = page.getByLabel('Month')
  const type = page.getByLabel('Event type')
  const rows = page.getByRole('listitem')
  await type.selectOption('Concert')
  await expect(page).toHaveURL('/events?type=Concert')
  await month.fill('2099-01')
  await expect(page).toHaveURL('/events?type=Concert&month=2099-01')
  await expect(rows).toHaveCount(9)
  await expect(rows.first()).toContainText('Winter concert 0')
  await expect(rows.first()).toContainText('Recital hall')
  await expect(rows.first()).toContainText('WAT')
  await expect(rows.last()).toContainText('Winter concert 8')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('Winter concert 9')
  await type.selectOption('Service')
  await expect(rows.first()).toContainText('Service')
  await expect(page.getByRole('button', { name: 'Previous' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Past' }).click()
  await expect(page.getByText('No events match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page).toHaveURL('/events?period=Past')
  await expect(type).toHaveValue('')
  await expect(month).toHaveValue('')
  await expect(page.getByRole('button', { name: 'Clear filters' })).toHaveCount(0)
  await type.selectOption('Concert')
  await expect(page).toHaveURL('/events?period=Past&type=Concert')
  await month.fill('1999-06')
  await expect(page).toHaveURL('/events?period=Past&type=Concert&month=1999-06')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Past' })).toHaveAttribute('aria-pressed', 'true')
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('Archive concert')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('event details connect programme, calendar export, repertoire and performance history', async ({ page, request }) => {
  const member = await fixture(request)
  await member.status('active')
  await songFixture()
  const start = Date.UTC(2023, 3, 23, 15)
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'events/Past recital'), {
      title: 'Past recital', type: 'Outreach', venue: 'Chapel, UNIZIK', published: true,
      startsAt: start, endsAt: start + 3600000, performedScoreIds: ['score-0'],
    })
    await setDoc(doc(db, 'eventDetails/Past recital'), {
      description: 'Choir outreach and recital.', programme: ['Welcome', { title: 'Choir set', startsAt: start + 600000 }],
      scoreIds: ['draft14', 'score-0', 'score-0', 'missing14'],
    })
    await setDoc(doc(db, 'scores/draft14'), { scoreId: 'draft14', published: false, title: 'Unpublished' })
  })
  await login(page, member)
  await expect(page).toHaveURL('/home')
  await page.goto('/events?period=Past&type=Outreach&month=2023-04')
  await page.getByRole('link', { name: 'Past recital' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Past recital')
  await expect(page.getByText('Choir outreach and recital.')).toBeVisible()
  const items = page.getByRole('region', { name: 'Programme' }).getByRole('listitem')
  await expect(items.first()).toContainText('Welcome')
  await expect(items.last()).toContainText('Choir set')
  const downloads = page.waitForEvent('download')
  await page.getByRole('link', { name: /Export calendar/ }).click()
  const download = await downloads
  expect(download.suggestedFilename()).toBe('cor-choir-event.ics')
  const calendar = await readFile(await download.path(), 'utf8')
  expect(calendar).toContain('SUMMARY:Past recital\r\n')
  expect(calendar).toContain('DTSTART:20230423T150000Z\r\nDTEND:20230423T160000Z')
  expect(calendar).toContain('LOCATION:Chapel\\, UNIZIK')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Back to events' }).click()
  await expect(page.getByLabel('Month')).toHaveValue('2023-04')
  await page.getByRole('link', { name: 'Past recital' }).click()
  const repertoire = page.getByRole('region', { name: 'Repertoire' }).getByRole('link')
  await expect(repertoire).toHaveCount(1)
  await repertoire.click()
  await expect(page).toHaveURL('/music/score-0')
  await page.getByRole('link', { name: 'Past recital' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Past recital')
  await page.goto('/events/missing')
  await expect(page.getByRole('alert')).toContainText('Could not load event details')
})

test('publishes a notice, pins it once and pages through released announcements', async ({ page, request }) => {
  test.setTimeout(60000)
  const admin = await fixture(request)
  await admin.status('active', 'administrator')
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    const batch = writeBatch(db)
    batch.set(doc(db, 'announcements/draft15'), { published: false, released: false, title: 'Private draft' })
    for (let i = 0; i < 12; i++) {
      batch.set(doc(db, 'announcements', 'item15-' + i), {
        title: 'Update ' + i, body: 'Please check the schedule.', published: true, released: true, publishedAt: 1700000000000,
      })
    }
    await batch.commit()
  })
  await login(page, admin)
  await page.getByRole('link', { name: 'More', exact: true }).click()
  await page.getByRole('link', { name: 'Announcements', exact: true }).click()
  await page.getByRole('button', { name: 'New announcement' }).click()
  const title = 'Practice update ' + randomUUID().slice(0, 6)
  await page.getByLabel('Title').fill(title)
  await page.getByLabel('Message').fill('Bring folders.\nArrive early.')
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  await page.getByRole('button', { name: 'Pin to top' }).click()
  await expect(page.getByText('Pinned', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Announcements', exact: true }).click()
  const rows = page.getByRole('listitem')
  await expect(rows.first()).toContainText(title)
  await expect(rows.filter({ hasText: title })).toHaveCount(1)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Page 2')).toBeVisible()
  await expect(rows.filter({ hasText: title })).toHaveCount(0)
  await page.getByRole('button', { name: 'Previous' }).click()
  await page.getByRole('link', { name: new RegExp(title) }).click()
  await page.getByRole('button', { name: 'Unpin announcement' }).click()
  await expect(page.getByRole('button', { name: 'Pin to top' })).toBeVisible()
  await admin.status('active', 'member')
  await expect(page.getByRole('button', { name: 'Pin to top' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Announcements', exact: true }).click()
  await expect(rows.first()).toContainText(title)
  await expect(page.getByRole('button', { name: 'New announcement' })).toHaveCount(0)
  await page.goto('/more/announcements/draft15')
  await expect(page.getByRole('alert')).toContainText('Could not load announcement')
})

test('notifications preserve private read status, suppress duplicates and honor preferences', async ({ page, request }) => {
  test.setTimeout(60000)
  const member = await fixture(request)
  await member.status('active')
  const start = Date.now() + 600000
  const schedule = (startsAt: number) => env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'events/notice16'), {
      published: true, title: 'Practice concert', startsAt, venue: 'Demo hall',
    })
  })
  await schedule(start)
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'announcements/news16'), {
      published: true, released: true, title: 'Concert notice', body: 'Rehearse together.', publishedAt: Date.now(),
    })
    await setDoc(doc(db, 'announcementBoard/pin'), { id: 'news16' })
  })
  await login(page, member)
  await page.getByRole('link', { name: 'More', exact: true }).click()
  await page.getByRole('link', { name: 'Notifications', exact: true }).click()
  const item = page.getByRole('listitem').filter({ hasText: 'Concert notice' })
  const concert = page.getByRole('listitem').filter({ hasText: 'Practice concert' })
  await expect(item).toHaveCount(1)
  await item.getByRole('button', { name: /Mark read/ }).click()
  await expect(item.getByRole('button', { name: /Mark unread/ })).toBeVisible()
  await page.reload()
  await expect(item.getByRole('button', { name: /Mark unread/ })).toBeVisible()
  await page.getByRole('button', { name: 'Unread', exact: true }).click()
  await expect(item).toHaveCount(0)
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await item.getByRole('button', { name: /Mark unread/ }).click()
  await expect(item.getByRole('button', { name: /Mark read/ })).toBeVisible()
  await item.getByRole('link').click()
  await expect(page).toHaveURL('/more/announcements/news16')
  await page.goBack()
  await expect(item.getByRole('button', { name: /Mark unread/ })).toBeVisible()
  await concert.getByRole('button', { name: /Mark read/ }).click()
  await expect(concert.getByRole('button', { name: /Mark unread/ })).toBeVisible()
  await schedule(start + 60000)
  await page.getByRole('button', { name: 'Refresh notifications' }).click()
  await expect(concert.getByRole('button', { name: /Mark read/ })).toBeVisible()
  await page.getByRole('button', { name: 'Preferences', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Announcements' }).uncheck()
  await page.getByRole('button', { name: 'Save preferences' }).click()
  await expect(page.getByRole('checkbox', { name: 'Announcements' })).toHaveCount(0)
  await page.reload()
  await expect(concert).toHaveCount(1)
  await expect(item).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/sign-in')
  const second = await fixture(request)
  await second.status('active')
  await login(page, second)
  await expect(page).toHaveURL('/home')
  await page.goto('/more/notifications')
  await expect(item.getByRole('button', { name: /Mark read/ })).toBeVisible()
})

test('More connects member tools and restricts administration on direct access and role changes', async ({ page, request }) => {
  test.setTimeout(60000)
  const member = await fixture(request)
  await member.status('active')
  await login(page, member)
  const main = page.getByRole('main')
  const more = page.getByRole('navigation').getByRole('link', { name: 'More' })
  const administration = main.getByRole('link', { name: 'Administration' })
  await more.click()
  await expect(main.getByRole('link')).toHaveText([
    'Members', 'Announcements', 'Notifications', 'My profile', 'Downloads', 'Settings',
  ])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await main.getByRole('link', { name: 'Settings' }).click()
  await expect(page).toHaveTitle('Settings · COR CHOIR')
  await expect(more).toHaveAttribute('aria-current', 'page')
  await expect(main.getByRole('link', { name: /My profile/ })).toHaveAttribute('href', '/more/profile')
  await expect(main.getByRole('link', { name: /Downloads/ })).toHaveAttribute('href', '/more/downloads')
  await main.getByRole('link', { name: /Notification preferences/ }).click()
  await expect(page.getByRole('checkbox', { name: 'Events' })).toBeChecked()
  await page.getByRole('button', { name: 'Save preferences' }).click()
  await expect(page).toHaveURL('/more/notifications')
  await page.goto('/more/administration')
  await expect(page).toHaveURL('/more')
  await expect(administration).toHaveCount(0)
  await member.status('active', 'administrator')
  await administration.click()
  await expect(page).toHaveTitle('Administration · COR CHOIR')
  await expect(main.getByRole('heading', { name: 'Membership requests' })).toBeVisible()
  await expect(main.getByRole('link', { name: 'Announcements' })).toHaveAttribute('href', '/more/announcements')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await member.status('active')
  await expect(page).toHaveURL('/more')
  await expect(administration).toHaveCount(0)
  await expect(main.getByText('Membership requests')).toHaveCount(0)
})

test('Settings saves directory privacy, clears downloads without revoking access and signs out', async ({ page, request }) => {
  test.setTimeout(60000)
  const member = await fixture(request)
  await member.status('active')
  await mediaFixture()
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'profiles', member.uid), { name: 'Private Singer', voice: 'Bass', avatar: 'Notes' })
  })
  await login(page, member)
  await expect(page).toHaveURL('/home')
  const download = async () => {
    await page.goto('/music/score-0')
    await page.getByRole('button', { name: 'Download Alto' }).click()
    await expect(page.getByText('Saved for offline use')).toBeVisible()
    await page.getByRole('navigation').getByText('More').click()
    await page.getByRole('link', { name: 'Settings' }).click()
  }
  await download()
  const listed = page.getByLabel('List me in Members')
  await expect(listed).not.toBeChecked()
  await listed.click()
  await expect(page.getByText('Listed in Members.')).toBeVisible()
  await page.reload()
  await expect(listed).toBeChecked()
  await listed.click()
  await expect(page.getByText('Hidden from Members.')).toBeVisible()
  const clear = page.getByRole('button', { name: 'Clear downloads' })
  await clear.click()
  await page.getByText('Cancel').click()
  await clear.click()
  await page.getByText('Confirm removal').click()
  await expect(page.getByText('Downloads cleared.')).toBeVisible()
  expect(await page.evaluate(uid => caches.has('cor-scores-v1-' + uid), member.uid)).toBe(false)
  await page.getByRole('navigation').getByText('Music').click()
  await page.getByRole('link', { name: /Autumn Light/ }).first().click()
  await page.getByRole('button', { name: 'Download Alto' }).click()
  await expect(page.getByText('Saved for offline use')).toBeVisible()
  await page.goto('/more/settings')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/sign-in')
  expect(await page.evaluate(uid => caches.has('cor-scores-v1-' + uid), member.uid)).toBe(false)
})

test('administration manages access and catalog metadata and shows the audit trail', async ({ page, request }) => {
  test.setTimeout(90000)
  const admin = await fixture(request)
  await admin.status('active', 'administrator')
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'accountStatus/!demo19'), { status: 'active', role: 'administrator' })
    await setDoc(doc(db, 'scores/!edit19'), {
      title: 'Edit sample', published: false, category: 'Hymn', composer: 'Demo', key: 'edit sample', scoreId: '!edit19',
    })
  })
  await login(page, admin)
  await expect(page).toHaveURL('/home')
  await page.goto('/more/administration')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Members & roles').click()
  await button('Edit !demo19').click()
  await page.getByRole('combobox', { name: 'Role', exact: true }).selectOption('executive')
  await button('Review change').click()
  await button('Confirm access change').click()
  await expect(page.getByText('Changes saved.')).toBeVisible()
  await button('Music').click()
  await button('Edit Edit sample').click()
  await page.getByLabel('Title', { exact: true }).fill('Updated sample')
  await page.getByLabel('Published to active members').check()
  await button('Save score').click()
  await button('Edit Updated sample').click()
  await page.getByLabel('Published to active members').uncheck()
  await button('Save score').click()
  await expect(button('Edit Updated sample')).toBeVisible()
  for (const [tab, kind] of [['Music', 'score'], ['Rehearsals', 'rehearsal'], ['Events', 'event']] as const) {
    await button(tab).click()
    await button('New ' + kind).click()
    await page.getByLabel('Title', { exact: true }).fill('Test ' + kind)
    if (kind !== 'score') {
      await page.getByLabel('Starts (WAT)').fill('2041-02-03T18:30')
      await page.getByLabel('Venue').fill('Demo chapel')
    }
    if (kind !== 'score') await page.getByLabel('Published to active members').check()
    await button('Save ' + kind).click()
    await expect(page.getByText('Changes saved.')).toBeVisible()
  }
  await button('Audit trail').click()
  for (const action of ['Music · draft', 'Music · published', 'Events · published', 'Rehearsals · published',
    'Members & roles · active executive']) {
    await expect(page.getByRole('heading', { name: action, exact: true }).first()).toBeVisible()
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await admin.status('active')
  await expect(page).toHaveURL('/more')
  await expect(button('Audit trail')).toHaveCount(0)
})

test('keyboard navigation and automated accessibility checks on core screens', async ({ page, request }) => {
  test.setTimeout(150000)
  const account = await fixture(request)
  await account.status('active', 'administrator')
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'announcements/accessible'), {
      published: true, released: true, title: 'Choir news', body: 'Rehearsal', publishedAt: Date.now(),
    })
  })
  const issues: string[] = []
  async function scan() {
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    for (const issue of result.violations) {
      for (const node of issue.nodes) issues.push([new URL(page.url()).pathname, issue.id, ...node.target].join(' '))
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.goto('/sign-in')
  await expect(page.getByLabel('Email address')).toBeVisible()
  await scan()
  await login(page, account)
  await expect(page).toHaveURL('/home')
  await expect(page.locator('main')).toBeFocused()
  await scan()
  await page.getByRole('navigation').getByText('More').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Members', exact: true })).toBeFocused()
  await scan()
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByText('Directory privacy')).toBeVisible()
  await expect(page.getByLabel('List me in Members')).toBeVisible()
  await scan()
  await page.getByRole('link', { name: /Notification preferences/ }).click()
  await expect(page.getByRole('checkbox', { name: 'Events' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Unread · Mark read · Choir news/ })).toBeVisible()
  await scan()
  await page.goto('/more/administration')
  await page.getByRole('button', { name: 'Events', exact: true }).click()
  await page.getByRole('button', { name: 'New event' }).click()
  await scan()
  expect(issues).toEqual([])
})

test('one account shares preferences across devices while downloads stay local and revocation closes both', async ({
  page, request, browser,
}, testInfo) => {
  test.setTimeout(90000)
  const member = await fixture(request)
  await member.status('active')
  await mediaFixture()
  const phone = testInfo.project.name === 'desktop'
  const other = await browser.newPage({
    viewport: phone ? { width: 320, height: 720 } : { width: 1280, height: 800 },
    hasTouch: phone, timezoneId: 'America/New_York',
  })
  try {
    for (const tab of [page, other]) {
      await login(tab, member)
      await expect(tab).toHaveURL('/home')
    }
    await page.goto('/more/notifications?preferences=1')
    await page.getByRole('checkbox', { name: 'Events' }).uncheck()
    await page.getByText('Save preferences').click()
    await expect(page).toHaveURL('/more/notifications')
    await other.goto('/more/notifications?preferences=1')
    const events = other.getByRole('checkbox', { name: 'Events' })
    await expect(events).toBeVisible()
    await expect(events).not.toBeChecked()
    await page.goto('/music/score-0')
    await page.getByRole('button', { name: 'Download Alto' }).click()
    await expect(page.getByText('Saved for offline use')).toBeVisible()
    await other.goto('/more/settings')
    await expect(other.getByText('No saved files on this device.')).toBeVisible()
    await page.context().setOffline(true)
    await expect(page.getByRole('button', { name: 'Listen to Alto', exact: true })).toBeVisible()
    await member.status('suspended')
    await expect(other.getByText('Account suspended')).toBeVisible()
    await page.context().setOffline(false)
    await expect(page.getByText('Account suspended')).toBeVisible({ timeout: 30000 })
    await expect.poll(() => page.evaluate(uid => caches.has('cor-scores-v1-' + uid), member.uid)).toBe(false)
  } finally {
    await other.close()
  }
})
