import { afterAll, beforeAll, expect, it } from 'vitest'
import { assertFails, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { getAuth, signInAnonymously } from 'firebase/auth'
import { createEmulatorAuth } from '../src/services/emulatorAuth'
import type { Identity } from '../src/services/contracts'

let env: RulesTestEnvironment
beforeAll(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080'
      || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
    throw new Error('Run npm run test:rules with local emulators only')
  }
  env = await initializeTestEnvironment({ projectId: 'demo-cor-choir' })
})
afterAll(async () => { await env?.cleanup() })

it('keeps the synthetic auth session in the emulator and signs out', async () => {
  const adapter = createEmulatorAuth()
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
