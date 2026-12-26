import { describe, expect, it } from 'vitest'
import { flags, enabledModules, navigation } from './registry'
import { createServices } from '../services/auth'

describe('public scaffold', () => {
  it('registers distinct routes in navigation order', () => {
    expect(navigation.map(m => m.label)).toEqual(['Home', 'Rehearsals', 'Music', 'Events', 'More'])
    expect(new Set(navigation.map(m => m.path)).size).toBe(navigation.length)
  })
  it('removes disabled routes and keeps unapproved services off', () => {
    expect(enabledModules({ music: false }).some(m => m.path === '/music')).toBe(false)
    expect(flags.privateMedia).toBe(false)
    expect(flags.push).toBe(false)
  })
  it('defaults to a signed-out identity', async () => {
    const { auth } = await createServices()
    const states: unknown[] = []
    const stop = auth.observe(user => states.push(user))
    await auth.signOut()
    stop()
    expect(states).toEqual([null])
  })
})
