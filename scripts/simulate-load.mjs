import console from 'node:console'
import process from 'node:process'
import { performance } from 'node:perf_hooks'
import { Buffer } from 'node:buffer'
// Only run via npm run test:load on a fresh, isolated Firestore emulator.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, setDoc, where, writeBatch,
} from 'firebase/firestore'

const accounts = Number(process.env.COR_SIMULATION_ACCOUNTS ?? 600)
assert.ok([500, 600, 1000].includes(accounts), 'Use a 500, 600 or 1000 member fixture')
const projectId = 'demo-cor-choir'
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080', 'Local emulator required')
const env = await initializeTestEnvironment({ projectId, firestore: { host: '127.0.0.1', port: 8080 } })
const prefix = randomUUID()
const uid = i => prefix + '-' + i

async function seed(context) {
  const db = context.firestore()
  for (const path of ['accountStatus', 'directory', 'scores']) {
    const sample = await getDocsFromServer(query(collection(db, path), limit(1)))
    assert.ok(sample.empty, 'Use a fresh emulator')
  }
  for (let start = 0; start < accounts; start += 200) {
    const batch = writeBatch(db)
    for (let i = start; i < Math.min(accounts, start + 200); i++) {
      const name = 'Demo singer ' + i
      batch.set(doc(db, 'accountStatus', uid(i)), { status: 'active', role: 'member' })
      batch.set(doc(db, 'directory', uid(i)), { name, key: name.toLowerCase(), voice: 'Alto' })
      if (i < 40) batch.set(doc(db, 'scores', uid(i)), {
        scoreId: uid(i), title: 'Sample ' + i, key: 'sample ' + i, category: 'Other', composer: '', published: i >= 10,
      })
    }
    await batch.commit()
  }
}

const clients = new Map()
async function session(i, reuse) {
  const beginning = performance.now()
  if (!reuse) clients.set(i, env.authenticatedContext(uid(i)).firestore())
  const db = clients.get(i)
  const access = await getDocFromServer(doc(db, 'accountStatus', uid(i)))
  assert.equal(access.get('status'), 'active')
  const authorized = performance.now()
  const [directory, music] = await Promise.all([
    getDocsFromServer(query(collection(db, 'directory'), orderBy('key'), limit(11))),
    getDocsFromServer(query(collection(db, 'scores'), where('published', '==', true), orderBy('key'), limit(11))),
  ])
  assert.equal(directory.size, 11)
  assert.equal(music.size, 11)
  assert.ok(directory.docs.every(row => !('email' in row.data())))
  assert.ok(music.docs.every(row => row.get('published') === true))
  const listed = performance.now()
  const ref = doc(db, 'notificationSettings', uid(i))
  const preferences = { events: i % 2 === 0, announcements: true, rehearsals: reuse }
  await setDoc(ref, preferences)
  const check = await getDocFromServer(ref)
  assert.deepEqual(check.data(), preferences)
  const verified = performance.now()
  const elapsed = verified - beginning
  const records = [access, ...directory.docs, ...music.docs, check].map(row => row.data())
  return {
    elapsed, reads: records.length, bytes: Buffer.byteLength(JSON.stringify(records)),
    accessMs: authorized - beginning, pagesMs: listed - authorized, preferencesMs: verified - listed,
  }
}

try {
  await env.withSecurityRulesDisabled(seed)
  for (const [count, reuse] of [[20, false], [100, false], [100, true]]) {
    const start = performance.now()
    const results = await Promise.allSettled(Array.from({ length: count }, (_, i) => session(count + i, reuse)))
    const successes = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])
    const times = successes.map(s => s.elapsed).sort((a, b) => a - b)
    const percentile = p => Math.ceil(times[Math.ceil(p * times.length) - 1])
    const phase95 = key => {
      const samples = successes.map(result => result[key]).sort((a, b) => a - b)
      return Math.ceil(samples[Math.ceil(samples.length * .95) - 1])
    }
    console.log(JSON.stringify({
      accessP95Ms: phase95('accessMs'), pagesP95Ms: phase95('pagesMs'), preferencesP95Ms: phase95('preferencesMs'),
      accounts, concurrent: count, reuse, successes: successes.length, failures: count - successes.length,
      wallMs: Math.ceil(performance.now() - start), p50Ms: percentile(.5), p95Ms: percentile(.95), maxMs: percentile(1),
      returnedDocuments: successes.reduce((sum, s) => sum + s.reads, 0),
      verifiedWrites: successes.length, jsonBytes: successes.reduce((sum, s) => sum + s.bytes, 0),
    }))
    for (const result of results) if (result.status === 'rejected') throw result.reason
    assert.equal(successes.length, count)
    assert.ok(successes.every(s => s.reads === 24))
  }
} finally {
  await env.cleanup()
}
