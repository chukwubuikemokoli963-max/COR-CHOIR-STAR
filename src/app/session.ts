import type { Access, Services } from '../services/contracts'
import { entryRoutes, homePath } from './registry'

export type Session = 'checking' | 'guest' | 'active-admin' | Access

// Detach the old status stream before changing users. Late snapshots must never
// grant the previous user's access to a new session.
export function observeSession({ auth, data }: Services, update: (session: Session) => void) {
  let generation = 0
  let stopAccess: (() => void) | undefined
  const stopAuth = auth.observe(user => {
    const current = ++generation
    stopAccess?.()
    stopAccess = undefined
    if (!user) return update('guest')
    if (!data) return update('unavailable')
    update('checking')
    stopAccess = data.observeAccess(user.uid, (status, canReview) => {
      if (current === generation) update(status === 'active' && canReview ? 'active-admin' : status)
    })
  })
  return () => {
    generation++
    stopAuth()
    stopAccess?.()
  }
}

export function redirectFor(session: Exclude<Session, 'checking'>, path: string) {
  const publicPath = Object.values(entryRoutes).some(route => route.path === path)
  const statusPath = entryRoutes.status.path
  if (session === 'guest') return !publicPath || path === statusPath ? entryRoutes.signIn.path : null
  if (session === 'unregistered' && path === entryRoutes.register.path) return null
  if (session === 'active' || session === 'active-admin') return publicPath ? homePath : null
  return path === statusPath ? null : statusPath
}
