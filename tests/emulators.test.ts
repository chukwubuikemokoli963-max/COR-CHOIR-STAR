import { logChange } from '../src/services/audit'
import { releaseLegacyAnnouncements } from '../scripts/release-announcements'
import { refreshDashboard } from '../scripts/refresh-dashboard'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore'
import { getAuth, signInAnonymously } from 'firebase/auth'
import { createEmulatorServices } from '../src/services/emulatorAuth'
import type { Identity } from '../src/services/contracts'

let env: RulesTestEnvironment
beforeAll(async () => {
  if (process.env.COR_EPHEMERAL_TESTS !== 'true'
      || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080'
      || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
    throw new Error('Run npm run test:rules with local emulators only')
  }
  env = await initializeTestEnvironment({ projectId: 'demo-cor-choir' })
})
beforeEach(async () => { await env.clearFirestore() })
afterAll(async () => { await env?.cleanup() })

it('keeps the synthetic auth session in the emulator and signs out', async () => {
  const adapter = createEmulatorServices().auth
  const { user } = await signInAnonymously(getAuth())
  const states: (Identity | null)[] = []
  const unsubscribe = adapter.observe(value => states.push(value))
  await expect.poll(() => states.at(-1)).toEqual({ uid: user.uid, emailVerified: false })
  await adapter.signOut()
  await expect.poll(() => states.at(-1)).toBeNull()
  unsubscribe()
})

it.each(['guest', 'member'])('rejects private reads and self-promotion by %s', async actor => {
  const context = actor === 'guest' ? env.unauthenticatedContext() : env.authenticatedContext('test')
  const record = doc(context.firestore(), 'members/test')
  await assertFails(getDoc(record))
  await assertFails(setDoc(record, { role: 'administrator', status: 'active' }))
})

it('allows one status read and denies listing, other accounts and self-activation', async () => {
  const own = env.authenticatedContext('one').firestore()
  await assertSucceeds(getDoc(doc(own, 'accountStatus/one')))
  await assertFails(getDoc(doc(own, 'accountStatus/two')))
  await assertFails(getDocs(collection(own, 'accountStatus')))
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'accountStatus/one')))
  await assertFails(setDoc(doc(own, 'accountStatus/one'), { status: 'active' }))
})

function applicant(uid: string) {
  return env.authenticatedContext(uid, { email: uid + '@example.test' }).firestore()
}

function apply(uid: string, extra = {}, status = { status: 'pending' }) {
  const db = applicant(uid)
  const batch = writeBatch(db)
  batch.set(doc(db, 'registrations', uid), {
    name: 'Test Singer', email: uid + '@example.test', voice: 'Alto',
    consent: true, consentVersion: 'membership-v1', submittedAt: serverTimestamp(),
    decision: 'pending', ...extra,
  })
  batch.set(doc(db, 'accountStatus', uid), status)
  return batch.commit()
}

async function setAccess(uid: string, role: string, status = 'active') {
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'accountStatus', uid), { status, role })
  })
}

function review(actor: string, uid: string, decision: 'approved' | 'rejected', extra = {}, listing?: object) {
  const db = applicant(actor)
  const batch = writeBatch(db)
  batch.update(doc(db, 'registrations', uid), {
    auditId: logChange(collection(db, 'adminAudit').firestore, batch, actor, 'registrations', uid, decision), decision, reviewedAt: serverTimestamp(), reviewedBy: actor, ...extra,
  })
  batch.set(doc(db, 'accountStatus', uid), decision === 'approved'
    ? { status: 'active', role: 'member' }
    : { status: 'deactivated', rejected: true })
  if (listing) {
    batch.set(doc(db, 'directory', uid), listing)
    batch.set(doc(db, 'directoryContacts', uid), { email: uid + '@example.test' })
  }
  return batch.commit()
}

it('accepts one consented application only, with a matching email and pending status', async () => {
  await assertFails(setDoc(doc(applicant('solo'), 'accountStatus/solo'), { status: 'pending' }))
  await assertFails(apply('bad', { consent: false }))
  await assertFails(apply('bad', { email: 'other@example.test' }))
  await assertFails(apply('bad', { voice: 'invalid' }))
  await assertFails(apply('bad', { role: 'administrator' }))
  await assertFails(apply('bad', {}, { status: 'active' }))
  await assertSucceeds(apply('first'))
  await assertFails(apply('first', { name: 'Replacement' }))
  await assertFails(getDoc(doc(applicant('first'), 'registrations/first')))
  await assertFails(review('first', 'first', 'approved'))
})

it('restricts bounded pending queries and decisions to active administrators', async () => {
  await assertSucceeds(apply('waiting'))
  await setAccess('manager', 'administrator')
  await setAccess('ordinary', 'member')
  await setAccess('paused', 'administrator', 'suspended')
  function pending(uid: string, size = 20) {
    return getDocs(query(collection(applicant(uid), 'registrations'), where('decision', '==', 'pending'), limit(size)))
  }
  await assertFails(pending('manager', 21))
  await assertFails(getDocs(collection(applicant('manager'), 'registrations')))
  await assertSucceeds(pending('manager'))
  for (const actor of ['ordinary', 'paused', 'waiting']) {
    await assertFails(pending(actor))
    await assertFails(review(actor, 'waiting', 'approved'))
  }
  await assertFails(review('manager', 'waiting', 'approved', { voice: 'Tenor' }))
  await assertFails(review('manager', 'waiting', 'approved', { reviewedBy: 'someoneElse' }))
  await assertFails(setDoc(doc(applicant('manager'), 'accountStatus/waiting'), { status: 'active', role: 'member' }))
  await assertSucceeds(review('manager', 'waiting', 'approved'))
  await assertFails(review('manager', 'waiting', 'rejected'))
  expect((await getDoc(doc(applicant('waiting'), 'accountStatus/waiting'))).data())
    .toEqual({ status: 'active', role: 'member' })
})

it('records a rejection without allowing resubmission or a second decision', async () => {
  await setAccess('reviewer', 'administrator')
  await assertSucceeds(apply('declined'))
  await assertSucceeds(review('reviewer', 'declined', 'rejected'))
  await assertFails(apply('declined'))
  await assertFails(review('reviewer', 'declined', 'approved'))
  expect((await getDoc(doc(applicant('declined'), 'accountStatus/declined'))).data())
    .toEqual({ status: 'deactivated', rejected: true })
})

it('publishes only opted-in, approved names and keeps email separate', async () => {
  await setAccess('director', 'administrator')
  await setAccess('reader', 'member')
  const row = { name: 'Test Singer', voice: 'Alto', key: 'test singer' }
  await apply('hidden', { listed: false })
  await assertFails(review('director', 'hidden', 'approved', {}, row))
  await assertSucceeds(review('director', 'hidden', 'approved'))
  await apply('listed', { listed: true })
  await assertFails(review('director', 'listed', 'approved'))
  await assertFails(review('director', 'listed', 'approved', {}, { ...row, email: 'test@example.test' }))
  await assertFails(review('director', 'listed', 'rejected', {}, row))
  await assertSucceeds(review('director', 'listed', 'approved', {}, row))
  const reader = applicant('reader')
  const results = await assertSucceeds(getDocs(query(collection(reader, 'directory'), limit(11))))
  expect(results.docs.map(item => item.data())).toEqual([row])
  await assertFails(setDoc(doc(reader, 'directory/reader'), row))
  await assertFails(getDocs(query(collection(reader, 'directory'), limit(12))))
  await assertFails(getDoc(doc(reader, 'directoryContacts/listed')))
  await assertFails(getDocs(collection(applicant('director'), 'directoryContacts')))
  for (const uid of ['listed', 'director']) {
    const contact = await assertSucceeds(getDoc(doc(applicant(uid), 'directoryContacts/listed')))
    expect(contact.get('email')).toBe('listed@example.test')
  }
  await setAccess('listed', 'member', 'suspended')
  await assertFails(getDoc(doc(applicant('director'), 'directoryContacts/listed')))
  await assertFails(getDoc(doc(applicant('listed'), 'directoryContacts/listed')))
})

it('blocks guests and inactive users from listing members or reading contact details', async () => {
  await setAccess('listed', 'member')
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'directoryContacts/listed'), { email: 'listed@example.test' })
  })
  const guest = env.unauthenticatedContext().firestore()
  await assertFails(getDocs(query(collection(guest, 'directory'), limit(1))))
  for (const status of ['pending', 'suspended', 'deactivated']) {
    await setAccess('inactive', 'administrator', status)
    const db = applicant('inactive')
    await assertFails(getDocs(query(collection(db, 'directory'), limit(1))))
    await assertFails(getDoc(doc(db, 'directoryContacts/listed')))
  }
})

it('confines profile edits to the active owner and blocks permission changes', async () => {
  const profile = { name: 'Test Singer', voice: 'Bass', avatar: 'Piano' }
  const own = doc(applicant('soloist'), 'profiles/soloist')
  await setAccess('soloist', 'member')
  await assertSucceeds(setDoc(own, profile))
  await assertSucceeds(getDoc(own))
  await assertFails(setDoc(own, { ...profile, role: 'administrator' }))
  await assertFails(setDoc(own, { ...profile, status: 'active' }))
  await assertFails(setDoc(own, { ...profile, voice: 'invalid' }))
  await assertFails(setDoc(own, { ...profile, avatar: 'https://example.test/photo' }))
  await setAccess('otherMember', 'member')
  const other = doc(applicant('otherMember'), 'profiles/soloist')
  await assertFails(getDoc(other))
  await assertFails(setDoc(other, profile))
  await setAccess('soloist', 'member', 'suspended')
  await assertFails(getDoc(own))
  await assertFails(setDoc(own, profile))
})

it('refreshes a bounded, active-only dashboard summary from published content', async () => {
  await setAccess('dashboardViewer', 'member')
  const viewer = doc(applicant('dashboardViewer'), 'dashboard/home')
  await refreshDashboard()
  const before = (await getDoc(viewer)).get('activeMembers')
  await setAccess('newSinger', 'member')
  await setAccess('newApplicant', 'member', 'pending')
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    const batch = writeBatch(db)
    const now = Date.now()
    batch.set(doc(db, 'scores/visible'), { published: true })
    batch.set(doc(db, 'scores/draft'), { published: false })
    batch.set(doc(db, 'events/past'), { published: true, startsAt: now - 10000 })
    batch.set(doc(db, 'events/future'), { published: true, startsAt: now + 86400000 })
    batch.set(doc(db, 'rehearsals/first'), { title: 'Choir practice', venue: 'Chapel', published: true, startsAt: now + 86400000 })
    batch.set(doc(db, 'rehearsals/later'), { title: 'Later', venue: 'Hall', published: true, startsAt: now + 172800000 })
    batch.set(doc(db, 'announcements/notice'), { title: 'Scores ready', body: 'Bring a folder.', published: true, publishedAt: now })
    batch.set(doc(db, 'dashboard/verse'), { reference: 'Psalm 100:1', verse: 'Make a joyful noise unto the LORD, all ye lands.' })
    await batch.commit()
  })
  expect((await getDoc(viewer)).get('activeMembers')).toBe(before)
  await refreshDashboard()
  expect((await getDoc(viewer)).data()).toMatchObject({
    activeMembers: before + 1, scores: 1, upcomingEvents: 1,
    rehearsal: { title: 'Choir practice' }, announcement: { title: 'Scores ready' },
    scripture: { reference: 'Psalm 100:1' },
  })
  await assertFails(setDoc(viewer, { scores: 999 }))
  await assertFails(getDoc(doc(applicant('newApplicant'), 'dashboard/home')))
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'dashboard/home')))
})

it('only lets active members query bounded pages of published scores', async () => {
  await setAccess('musicReader', 'member')
  await setAccess('waitingSinger', 'member', 'pending')
  const db = applicant('musicReader')
  const scores = collection(db, 'scores')
  const published = where('published', '==', true)
  await assertSucceeds(getDocs(query(scores, published, limit(11))))
  await assertFails(getDocs(query(scores, limit(10))))
  await assertFails(getDocs(query(scores, published, limit(12))))
  await assertFails(getDocs(query(scores, published)))
  await assertFails(setDoc(doc(db, 'scores/draft'), { published: true }))
  for (const client of [env.unauthenticatedContext().firestore(), applicant('waitingSinger')]) {
    await assertFails(getDocs(query(collection(client, 'scores'), published, limit(10))))
  }
})

it('keeps favorites private and checks ownership, membership and publication', async () => {
  await setAccess('collector', 'member')
  await setAccess('another', 'administrator')
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'scores/available'), { scoreId: 'available', published: true })
    await setDoc(doc(db, 'scores/withdrawn'), { scoreId: 'withdrawn', published: false })
  })
  const db = applicant('collector')
  const path = 'musicPreferences/collector/favorites'
  const result = await getDocs(query(collection(db, 'scores'), where('published', '==', true),
    where('scoreId', 'in', ['available', 'withdrawn', 'missing']), limit(10)))
  expect(result.docs.map(row => row.id)).toEqual(['available'])
  const own = doc(db, path, 'available')
  const other = applicant('another')
  const value = { saved: true }
  await assertSucceeds(setDoc(own, value))
  await assertSucceeds(getDocs(query(collection(db, path), limit(10))))
  await assertFails(getDocs(collection(db, path)))
  await assertFails(setDoc(own, { ...value, title: 'Extra' }))
  await assertFails(setDoc(doc(db, path, 'withdrawn'), value))
  await assertFails(getDocs(query(collection(other, path), limit(10))))
  await assertFails(setDoc(doc(other, path, 'available'), value))
  await assertFails(deleteDoc(doc(other, path, 'available')))
  await assertSucceeds(deleteDoc(own))
  await setAccess('collector', 'member', 'suspended')
  await assertFails(setDoc(own, value))
  await assertFails(getDocs(query(collection(db, path), limit(10))))
})

it('protects song details and limits performance queries to published events', async () => {
  await setAccess('singer09', 'member')
  await setAccess('pending09', 'member', 'pending')
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    for (const id of ['issued09', 'draft09']) {
      await setDoc(doc(db, 'scores', id), { published: id === 'issued09' })
      await setDoc(doc(db, 'songDetails', id), { voicing: 'SATB' })
    }
  })
  const db = applicant('singer09')
  await assertSucceeds(getDoc(doc(db, 'scores/issued09')))
  await assertSucceeds(getDoc(doc(db, 'songDetails/issued09')))
  await assertFails(getDoc(doc(db, 'scores/draft09')))
  await assertFails(getDoc(doc(db, 'songDetails/draft09')))
  await assertFails(getDocs(collection(db, 'songDetails')))
  await assertFails(setDoc(doc(db, 'songDetails/issued09'), { voicing: 'Other' }))
  await assertFails(getDocs(query(collection(db, 'events'), limit(10))))
  await assertFails(getDocs(query(collection(db, 'events'), where('published', '==', true), limit(11))))
  for (const client of [applicant('pending09'), env.unauthenticatedContext().firestore()]) {
    await assertFails(getDoc(doc(client, 'songDetails/issued09')))
    await assertFails(getDocs(query(collection(client, 'events'), where('published', '==', true), limit(10))))
  }
})

it('limits fixture files to the active member, published score and listed material', async () => {
  await setAccess('viewer10', 'member')
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'scores/item10'), { published: true })
    await setDoc(doc(db, 'songDetails/item10'), { materials: ['PDF', 'Alto', 'Unknown'] })
    for (const kind of ['PDF', 'Bass', 'Alto', 'Unknown']) {
      await setDoc(doc(db, 'scores/item10/materials', kind), { published: kind !== 'Alto' })
    }
  })
  const db = applicant('viewer10')
  const path = 'scores/item10/materials'
  const pdf = doc(db, path, 'PDF')
  await assertSucceeds(getDoc(pdf))
  await assertFails(getDocs(collection(db, path)))
  await assertFails(setDoc(pdf, { offlineAllowed: true }))
  for (const kind of ['Alto', 'Bass', 'Unknown']) await assertFails(getDoc(doc(db, path, kind)))
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), path, 'PDF')))
  await setAccess('viewer10', 'member', 'suspended')
  await assertFails(getDoc(pdf))
  await setAccess('viewer10', 'member')
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'scores/item10'), { published: false })
  })
  await assertFails(getDoc(pdf))
})

it('allows only active members to list bounded published rehearsals', async () => {
  await setAccess('singer11', 'member')
  const db = applicant('singer11')
  const rehearsals = collection(db, 'rehearsals')
  const published = where('published', '==', true)
  await assertSucceeds(getDocs(query(rehearsals, published, limit(11))))
  await assertFails(getDocs(query(rehearsals, published, limit(12))))
  await assertFails(getDocs(query(rehearsals, published)))
  await assertFails(getDocs(query(rehearsals, limit(10))))
  await assertFails(setDoc(doc(db, 'rehearsals/new'), { published: true }))
  await assertFails(getDocs(query(collection(env.unauthenticatedContext().firestore(), 'rehearsals'), published, limit(10))))
  for (const status of ['pending', 'suspended', 'deactivated']) {
    await setAccess('singer11', 'member', status)
    await assertFails(getDocs(query(rehearsals, published, limit(10))))
  }
})

it('protects rehearsal plans with the matching publication and active membership', async () => {
  await setAccess('member12', 'member')
  const db = applicant('member12')
  await env.withSecurityRulesDisabled(async context => {
    const local = context.firestore()
    for (const id of ['public12', 'draft12']) {
      await setDoc(doc(local, 'rehearsals', id), { published: id === 'public12' })
      await setDoc(doc(local, 'rehearsalDetails', id), { notes: 'Test plan' })
    }
  })
  for (const path of ['rehearsals', 'rehearsalDetails']) {
    await assertSucceeds(getDoc(doc(db, path, 'public12')))
    await assertFails(getDoc(doc(db, path, 'draft12')))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), path, 'public12')))
    await assertFails(setDoc(doc(db, path, 'public12'), { published: true }))
  }
  await assertFails(getDocs(query(collection(db, 'rehearsalDetails'), limit(1))))
  await setAccess('member12', 'member', 'suspended')
  await assertFails(getDoc(doc(db, 'rehearsalDetails/public12')))
})

it('denies event listing after suspension and blocks client publishing', async () => {
  await setAccess('reader13', 'member')
  const db = applicant('reader13')
  const request = query(collection(db, 'events'), where('published', '==', true), where('type', '==', 'Concert'), limit(10))
  await assertSucceeds(getDocs(request))
  await assertFails(setDoc(doc(db, 'events/publish13'), { published: true }))
  await setAccess('reader13', 'member', 'suspended')
  await assertFails(getDocs(request))
})

it('keeps event descriptions and programme private when unpublished or access is lost', async () => {
  await setAccess('viewer14', 'member')
  const db = applicant('viewer14')
  await env.withSecurityRulesDisabled(async context => {
    const local = context.firestore()
    for (const id of ['posted14', 'hidden14']) {
      await setDoc(doc(local, 'events', id), { published: id === 'posted14' })
      await setDoc(doc(local, 'eventDetails', id), { description: 'Synthetic description' })
    }
  })
  for (const path of ['events', 'eventDetails']) {
    await assertSucceeds(getDoc(doc(db, path, 'posted14')))
    await assertFails(getDoc(doc(db, path, 'hidden14')))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), path, 'posted14')))
    await assertFails(setDoc(doc(db, path, 'posted14'), { published: true }))
  }
  await assertFails(getDocs(query(collection(db, 'eventDetails'), limit(1))))
  await setAccess('viewer14', 'member', 'suspended')
  await assertFails(getDoc(doc(db, 'eventDetails/posted14')))
})

it('limits released announcements to active members and publishing and pins to administrators', async () => {
  await setAccess('poster15', 'administrator')
  await setAccess('reader15', 'member')
  const admin = applicant('poster15')
  const reader = applicant('reader15')
  const notice = { title: 'Meeting update', body: 'First line\nSecond line', released: true, publishedAt: Date.now(), published: true }
  const ref = doc(admin, 'announcements/published15')
  function post(id: string, data: object) {
    const batch = writeBatch(admin)
    const auditId = logChange(ref.firestore, batch, 'poster15', 'announcements', id, 'published')
    return batch.set(doc(admin, 'announcements', id), { ...data, auditId }).commit()
  }
  function pin(id: string | null) {
    const batch = writeBatch(admin)
    const auditId = logChange(ref.firestore, batch, 'poster15', 'announcementBoard', 'pin', id ? 'pinned ' + id : 'cleared')
    return batch.set(doc(admin, 'announcementBoard/pin'), { id, auditId }).commit()
  }
  await assertFails(setDoc(ref, notice))
  await assertSucceeds(post('published15', notice))
  await assertFails(post('published15', { ...notice, title: 'Overwrite' }))
  await assertFails(post('early15', { ...notice, publishedAt: Date.now() + 86400000 }))
  await assertFails(post('bad15', { ...notice, body: '   ' }))
  await assertFails(setDoc(doc(reader, 'announcements/other15'), notice))
  await assertFails(setDoc(doc(reader, 'announcementBoard/pin'), { id: 'published15' }))
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'announcements/draft15'), { ...notice, published: false })
    await setDoc(doc(db, 'announcements/future15'), { ...notice, released: false, publishedAt: Date.now() + 86400000 })
  })
  for (const id of ['draft15', 'future15']) {
    await assertFails(getDoc(doc(reader, 'announcements', id)))
    await assertFails(pin(id))
  }
  await assertSucceeds(pin('published15'))
  const feed = collection(reader, 'announcements')
  const published = where('published', '==', true)
  const released = where('released', '==', true)
  await assertSucceeds(getDocs(query(feed, published, released, limit(11))))
  await assertFails(getDocs(query(feed, published, released, limit(12))))
  await assertFails(getDocs(query(feed, published, limit(10))))
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'announcements/published15')))
  await setAccess('poster15', 'administrator', 'suspended')
  await assertFails(pin(null))
  await assertFails(getDoc(ref))
})

it('upgrades due legacy notices without releasing held or future messages', async () => {
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    const entry = { published: true, publishedAt: Date.now(), title: 'Legacy', body: 'Notice' }
    await setDoc(doc(db, 'announcements/legacy15'), entry)
    await setDoc(doc(db, 'announcements/held15'), { ...entry, released: false })
    await setDoc(doc(db, 'announcements/later15'), { ...entry, publishedAt: Date.now() + 3600000 })
  })
  await releaseLegacyAnnouncements()
  await setAccess('legacyReader', 'member')
  const db = applicant('legacyReader')
  await assertSucceeds(getDoc(doc(db, 'announcements/legacy15')))
  await assertFails(getDoc(doc(db, 'announcements/held15')))
  await assertFails(getDoc(doc(db, 'announcements/later15')))
})

it('isolates notification settings and receipts even from other administrators', async () => {
  await setAccess('reader16', 'member')
  await setAccess('admin16', 'administrator')
  const owner = applicant('reader16')
  const path = 'notificationSettings/reader16'
  const receipt = path + '/receipts/events:1000:event'
  const preferences = { announcements: true, events: true, rehearsals: false }
  const ref = doc(owner, path)
  await assertSucceeds(setDoc(ref, preferences))
  await assertSucceeds(getDoc(ref))
  await assertFails(setDoc(ref, { ...preferences, push: true }))
  await assertFails(setDoc(ref, { ...preferences, events: 'yes' }))
  await assertSucceeds(setDoc(doc(owner, receipt), { read: true }))
  await assertFails(setDoc(doc(owner, receipt), { read: true, title: 'extra' }))
  await assertFails(setDoc(doc(owner, path + '/receipts/invalid'), { read: true }))
  await assertSucceeds(getDocs(query(collection(owner, path + '/receipts'), limit(15))))
  await assertFails(getDocs(query(collection(owner, path + '/receipts'), limit(16))))
  await setAccess('reader16', 'member', 'suspended')
  for (const client of [owner, applicant('admin16'), env.unauthenticatedContext().firestore()]) {
    await assertFails(getDoc(doc(client, path)))
    await assertFails(setDoc(doc(client, path), preferences))
    await assertFails(getDocs(query(collection(client, path + '/receipts'), limit(15))))
    await assertFails(setDoc(doc(client, receipt), { read: false }))
  }
})

it('requires active owners to publish and withdraw both directory records together', async () => {
  await setAccess('reader', 'member')
  await setAccess('privacy', 'member')
  const db = applicant('privacy')
  const listing = doc(db, 'directory/privacy')
  const contact = doc(db, 'directoryContacts/privacy')
  const row = { name: 'Demo', key: 'demo', voice: 'Bass' }
  const email = 'privacy@example.test'
  await setDoc(doc(db, 'profiles/privacy'), { name: row.name, voice: row.voice, avatar: 'Notes' })
  await assertFails(setDoc(listing, row))
  const publish = (address: string, name = row.name) =>
    writeBatch(db).set(listing, { ...row, name }).set(contact, { email: address }).commit()
  await assertFails(publish('wrong@example.test'))
  await assertFails(publish(email, 'Different'))
  await assertSucceeds(publish(email))
  await assertFails(deleteDoc(contact))
  await assertFails(deleteDoc(listing))
  await assertFails(deleteDoc(doc(applicant('reader'), 'directory/privacy')))
  await assertSucceeds(writeBatch(db).delete(listing).delete(contact).commit())
  expect((await getDoc(contact)).exists()).toBe(false)
  await setAccess('privacy', 'member', 'suspended')
  await assertFails(publish(email))
})

it('requires a fresh, accurate and immutable audit record for each admin write', async () => {
  await setAccess('admin19', 'administrator')
  await setAccess('member19', 'member')
  const admin = applicant('admin19')
  const member = applicant('member19')
  const item = { title: 'Test', key: 'test', category: 'Hymn', composer: '', published: false, scoreId: 'entry19' }
  const record = doc(admin, 'scores/entry19')
  const create = (db: typeof admin, actor: string, action: string, extra = {}) => {
    const batch = writeBatch(db)
    const auditId = logChange(collection(db, 'scores').firestore, batch, actor, 'scores', 'entry19', action)
    return batch.set(doc(db, 'scores/entry19'), { ...item, auditId, ...extra }).commit()
  }
  await assertFails(setDoc(record, item))
  await assertFails(create(member, 'member19', 'draft'))
  await assertFails(create(admin, 'member19', 'draft'))
  await assertFails(create(admin, 'admin19', 'published'))
  await assertFails(create(admin, 'admin19', 'draft', { url: 'private' }))
  await assertFails(create(admin, 'admin19', 'draft', { key: 'wrong' }))
  await assertSucceeds(create(admin, 'admin19', 'draft'))
  const key = (await getDoc(record)).get('auditId')
  await assertFails(getDoc(doc(member, 'scores/entry19')))
  await assertFails(setDoc(record, { ...item, composer: 'Replacement', auditId: key }))
  await assertFails(deleteDoc(record))
  const entry = doc(admin, 'adminAudit', key)
  const audit = { actor: 'admin19', scope: 'scores', target: 'entry19', action: 'draft', at: serverTimestamp() }
  await assertFails(setDoc(entry, audit))
  await assertFails(setDoc(doc(collection(admin, 'adminAudit')), audit))
  await assertFails(deleteDoc(entry))
  await assertFails(getDocs(query(collection(member, 'adminAudit'), limit(1))))
  await assertFails(getDocs(query(collection(admin, 'adminAudit'), limit(11))))
  await assertSucceeds(getDocs(query(collection(admin, 'adminAudit'), limit(10))))
})

it('allows only active administrators to manage other reviewed users and removes both public projections', async () => {
  await setAccess('access19', 'administrator')
  await setAccess('managed19', 'member')
  await apply('first')
  await apply('declined')
  await review('access19', 'declined', 'rejected')
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'directory/managed19'), { name: 'Managed', voice: 'Alto', key: 'managed' })
    await setDoc(doc(db, 'directoryContacts/managed19'), { email: 'managed19@example.test' })
  })
  const change = (actor: string, target: string, status: string, role: string, clear = false) => {
    const db = applicant(actor)
    const batch = writeBatch(db)
    const ref = doc(db, 'accountStatus', target)
    const auditId = logChange(ref.firestore, batch, actor, 'accountStatus', target, status + ' ' + role)
    batch.update(ref, { status, role, auditId })
    if (clear) {
      batch.delete(doc(db, 'directory', target))
      batch.delete(doc(db, 'directoryContacts', target))
    }
    return batch.commit()
  }
  for (const uid of ['managed19', 'access19']) await assertFails(change(uid, uid, 'active', 'administrator'))
  await assertFails(change('access19', 'first', 'active', 'member'))
  await assertFails(change('access19', 'declined', 'active', 'member'))
  await assertFails(change('access19', 'managed19', 'active', 'unknown'))
  await assertFails(change('access19', 'managed19', 'suspended', 'member'))
  await assertSucceeds(change('access19', 'managed19', 'suspended', 'member', true))
  await assertSucceeds(change('access19', 'managed19', 'active', 'section-leader'))
  const user = applicant('managed19')
  expect((await getDoc(doc(user, 'directory/managed19'))).exists()).toBe(false)
  expect((await getDoc(doc(user, 'directoryContacts/managed19'))).exists()).toBe(false)
  await assertFails(getDocs(query(collection(user, 'accountStatus'), limit(10))))
  await assertFails(getDocs(query(collection(applicant('access19'), 'accountStatus'), limit(11))))
  await setAccess('access19', 'administrator', 'suspended')
  await assertFails(change('access19', 'managed19', 'active', 'member'))
})

it.each(['events', 'rehearsals'])('validates %s metadata and rejects unauthorized or mismatched audit writes', async area => {
  const id = 'check20'
  const owner = 'editor20'
  await setAccess('reader', 'member')
  await setAccess(owner, 'administrator')
  await setAccess('suspended20', 'administrator', 'suspended')
  const editor = applicant(owner)
  const member = applicant('reader')
  const target = doc(editor, area, id)
  const draft = { title: 'Service', startsAt: 1800000000000, venue: 'Chapel', published: false,
    ...(area === 'events' ? { type: 'Service' } : {}) }
  function save(actor: string, fields = {}, auditTarget = id) {
    const db = applicant(actor)
    const batch = writeBatch(db)
    const ref = doc(db, area, id)
    const auditId = logChange(ref.firestore, batch, actor, area, auditTarget, 'draft')
    return batch.set(ref, { ...draft, ...fields, auditId }, { merge: true }).commit()
  }
  for (const actor of ['reader', 'suspended20']) await assertFails(save(actor))
  await assertFails(save(owner, {}, 'other'))
  for (const fields of [{ startsAt: -1 }, { title: ' ' }, { venue: '' }, { type: 'Invalid' }, { privateNotes: 'x' }]) {
    await assertFails(save(owner, fields))
  }
  await assertSucceeds(save(owner))
  await assertSucceeds(getDoc(target))
  await assertFails(getDoc(doc(member, area, id)))
  await assertFails(getDocs(query(collection(member, area), limit(1))))
  await assertFails(getDocs(query(collection(editor, area), limit(11))))
  await assertFails(deleteDoc(target))
})
