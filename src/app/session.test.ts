import { expect, it, vi } from 'vitest'
import { signedOut } from '../services/auth'
import type { Access, Identity } from '../services/contracts'
import { observeSession, redirectFor } from './session'
import { navigation } from './registry'

it('protects every member page and restricts the status page', () => {
  for (const { path } of navigation) {
    expect(redirectFor('guest', path)).toBe('/sign-in')
    expect(redirectFor('active', path)).toBeNull()
    expect(redirectFor('active-admin', path)).toBeNull()
    for (const state of ['pending', 'rejected', 'suspended', 'deactivated', 'unregistered', 'unavailable'] as const) {
      expect(redirectFor(state, path)).toBe('/account-status')
      expect(redirectFor(state, '/sign-in')).toBe('/account-status')
      expect(redirectFor(state, '/account-status')).toBeNull()
    }
  }
  expect(redirectFor('guest', '/account-status')).toBe('/sign-in')
  expect(redirectFor('active', '/sign-in')).toBe('/home')
})

it('ignores stale access events after account changes and sign-out', () => {
  let identity!: (value: Identity | null) => void
  const callbacks = new Map<string, (status: Access) => void>()
  const detach = vi.fn()
  const update = vi.fn()
  const stop = observeSession({
    auth: { ...signedOut, observe(fn) { identity = fn; return detach } },
    data: { observeAccess(uid, fn) { callbacks.set(uid, fn); return detach } },
  }, update)
  identity({ uid: 'one', emailVerified: true })
  callbacks.get('one')!('active')
  identity({ uid: 'two', emailVerified: true })
  callbacks.get('one')!('active')
  expect(update).toHaveBeenLastCalledWith('checking')
  callbacks.get('two')!('pending')
  expect(update).toHaveBeenLastCalledWith('pending')
  identity(null)
  callbacks.get('two')!('active')
  expect(update).toHaveBeenLastCalledWith('guest')
  stop()
  expect(detach).toHaveBeenCalledTimes(3)
})

it('only guests and unregistered users can start or resume registration', () => {
  expect(redirectFor('guest', '/register')).toBeNull()
  expect(redirectFor('unregistered', '/register')).toBeNull()
  expect(redirectFor('pending', '/register')).toBe('/account-status')
  expect(redirectFor('rejected', '/register')).toBe('/account-status')
  expect(redirectFor('active-admin', '/register')).toBe('/home')
})
