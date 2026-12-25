import type { AuthService } from './contracts'

export const signedOut: AuthService = {
  observe(listener) {
    listener(null)
    return () => {}
  },
  async signOut() {},
}

export async function createAuth(): Promise<AuthService> {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true') {
    const { createEmulatorAuth } = await import('./emulatorAuth')
    return createEmulatorAuth()
  }
  return signedOut
}
