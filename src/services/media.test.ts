import type { Auth } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'
import { afterEach, expect, it, vi } from 'vitest'
import { mediaService } from './media'

afterEach(() => { vi.unstubAllGlobals() })

function fixture() {
  const auth = { currentUser: { uid: 'first' } }
  const media = mediaService(auth as Auth, {} as Firestore)
  const clear = vi.fn().mockResolvedValue(true)
  vi.stubGlobal('caches', { delete: clear, has: async () => false })
  media.verify('first')
  return { auth, media, clear }
}

it('purges the previous account even when auth changes outside the sign-out button', async () => {
  const { auth, media, clear } = fixture()
  auth.currentUser = { uid: 'second' }
  await media.accountChanged('second')
  expect(clear).toHaveBeenCalledWith('cor-scores-v1-first')
  await expect(media.storage.list()).rejects.toThrow('Access unavailable')
  media.verify('second')
  media.verify('first')
  await expect(media.storage.list()).resolves.toEqual([])
})

it('discards an offline response resolved after revocation and re-verification', async () => {
  const { media } = fixture()
  vi.stubGlobal('navigator', { onLine: false })
  const started = Promise.withResolvers<void>()
  const bytes = Promise.withResolvers<Blob>()
  vi.stubGlobal('caches', {
    match: async () => ({ blob: () => { started.resolve(); return bytes.promise } }),
    delete: async () => true,
  })
  const pending = media.storage.readSaved({ id: 'fixture', title: 'Example', kind: 'PDF' })
  await started.promise
  await media.revoke()
  media.verify('first')
  bytes.resolve(new Blob(['test']))
  await expect(pending).rejects.toThrow('Access changed')
})
