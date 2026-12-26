import type { Auth } from 'firebase/auth'
import { Bytes, doc, getDocFromServer, type Firestore } from 'firebase/firestore'
import { materials, type PracticeFile, type Score, type StorageService } from './contracts'
import { assertScoreId } from './songs'

const cacheName = (uid: string) => 'cor-scores-v1-' + encodeURIComponent(uid)
function path({ id, kind }: PracticeFile) {
  assertScoreId(id)
  if (!materials.includes(kind)) throw new Error('Invalid material')
  return '/offline/scores/' + encodeURIComponent(id) + (kind === 'PDF' ? '' : '/' + kind)
}

export async function downloadStatus(uid: string, id: string): Promise<Score['download']> {
  try {
    const name = cacheName(uid)
    if (!(await caches.has(name))) return 'Not downloaded'
    for (const kind of materials) {
      const hit = await caches.match(path({ id, kind, title: '' }), { cacheName: name })
      if (hit?.status === 200) return 'Downloaded'
    }
    return 'Not downloaded'
  } catch {
    return 'Status unavailable'
  }
}

// Only used by the loopback emulator adapter. Never accepts remote URLs.
export function mediaService(auth: Auth, db: Firestore) {
  let verified: string | undefined
  let generation = 0
  function session() {
    if (!verified || verified !== auth.currentUser?.uid) throw new Error('Access unavailable')
    return cacheName(verified)
  }
  function assertCurrent(name: string, ticket: number) {
    if (ticket !== generation || session() !== name) throw new Error('Access changed')
  }
  async function fetchMaterial(file: PracticeFile, download: boolean) {
    const owner = session()
    const ticket = generation
    path(file)
    const record = await getDocFromServer(doc(db, 'scores', file.id, 'materials', file.kind))
    assertCurrent(owner, ticket)
    if (!record.exists()) throw new Error('Unavailable')
    if (download && record.get('offlineAllowed') !== true) throw new Error('view-only')
    const type = record.get('contentType')
    const bytes = record.get('bytes')
    const accepted = file.kind === 'PDF' ? ['application/pdf'] : ['audio/wav', 'audio/mpeg', 'audio/ogg']
    if (!(bytes instanceof Bytes) || !accepted.includes(type)) throw new Error('Unsupported format')
    return new Blob([bytes.toUint8Array().slice()], { type })
  }

  const storage: StorageService = {
    open: file => fetchMaterial(file, false),
    async save(file) {
      const name = session()
      const ticket = generation
      const blob = await fetchMaterial(file, true)
      const estimate = await navigator.storage?.estimate?.()
      if (estimate?.quota !== undefined && estimate.usage !== undefined && blob.size > estimate.quota - estimate.usage) {
        throw new DOMException('Storage full', 'QuotaExceededError')
      }
      assertCurrent(name, ticket)
      const cache = await caches.open(name)
      assertCurrent(name, ticket)
      await cache.put(path(file), new Response(blob, {
        headers: { 'X-Choir-File': encodeURIComponent(JSON.stringify(file)) },
      }))
      // The cache may have been detached by sign-out while a write was pending.
      if (ticket !== generation) await cache.delete(path(file))
      assertCurrent(name, ticket)
    },
    async list() {
      const name = session()
      const ticket = generation
      const exists = await caches.has(name)
      assertCurrent(name, ticket)
      if (!exists) return []
      const cache = await caches.open(name)
      const records = await cache.matchAll()
      assertCurrent(name, ticket)
      return records.flatMap(record => {
        const header = record.headers.get('X-Choir-File')
        if (!header) return []
        const file: PracticeFile = JSON.parse(decodeURIComponent(header))
        path(file)
        return [file]
      })
    },
    async readSaved(file) {
      const name = session()
      // When connected, honor withdrawals and updated download permissions.
      if (navigator.onLine) return fetchMaterial(file, true)
      const ticket = generation
      const hit = await caches.match(path(file), { cacheName: name })
      if (!hit || session() !== name) throw new Error('Missing file')
      const blob = await hit.blob()
      assertCurrent(name, ticket)
      return blob
    },
    async remove(file) {
      const cache = await caches.open(session())
      await cache.delete(path(file))
    },
    async clearPrivateCache() {
      const uid = verified ?? auth.currentUser?.uid
      generation++
      if (uid && typeof caches !== 'undefined') await caches.delete(cacheName(uid))
    },
  }

  return {
    storage,
    verify(uid: string) {
      if (auth.currentUser?.uid === uid) verified = uid
    },
    accountChanged(uid?: string) {
      if (verified && verified !== uid) return this.revoke()
    },
    revoke() {
      const purge = storage.clearPrivateCache()
      verified = undefined
      return purge
    },
  }
}
