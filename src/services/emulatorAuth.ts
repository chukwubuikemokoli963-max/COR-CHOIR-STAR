import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, initializeAuth, inMemoryPersistence, onAuthStateChanged, signOut,
} from 'firebase/auth'
import type { AuthService } from './contracts'

let adapter: AuthService | undefined

export function createEmulatorAuth(): AuthService {
  if (adapter) return adapter
  const app = initializeApp({ projectId: 'demo-cor-choir', apiKey: 'demo-only' })
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  connectAuthEmulator(auth, 'http://127.0.0.1:9099')
  adapter = {
    observe(listener) {
      return onAuthStateChanged(auth, user => {
        listener(user && { uid: user.uid, emailVerified: user.emailVerified })
      }, () => listener(null))
    },
    signOut: () => signOut(auth),
  }
  return adapter
}
