import type { AuthService, Services } from './contracts'

async function unavailable(): Promise<void> {
  throw new Error('Authentication is not configured')
}

export const signedOut: AuthService = {
  observe(listener) {
    listener(null)
    return () => {}
  },
  createAccount: unavailable,
  signIn: unavailable,
  signInWithGoogle: unavailable,
  resetPassword: unavailable,
  async signOut() {},
}

export async function createServices(): Promise<Services> {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true') {
    const { createEmulatorServices } = await import('./emulatorAuth')
    return createEmulatorServices()
  }
  return { auth: signedOut }
}
