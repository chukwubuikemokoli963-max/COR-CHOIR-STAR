import type { Auth } from 'firebase/auth'
import {
  collection, deleteDoc, doc, documentId, getDocsFromServer, limit,
  orderBy, query, setDoc, startAfter, where, type Firestore,
} from 'firebase/firestore'
import type { LibraryService, Score } from './contracts'

const size = 10

// Read only. An absent cache or file never starts a network request.
async function downloadStatus(uid: string, id: string): Promise<Score['download']> {
  try {
    const cached = await caches.match('/offline/scores/' + encodeURIComponent(id), {
      cacheName: 'cor-scores-v1-' + encodeURIComponent(uid),
    })
    return cached?.status === 200 ? 'Downloaded' : 'Not downloaded'
  } catch {
    return 'Status unavailable'
  }
}

export function libraryService(auth: Auth, db: Firestore): LibraryService {
  const catalog = collection(db, 'scores')
  const published = where('published', '==', true)
  function account() {
    const uid = auth.currentUser?.uid
    if (!uid) throw new Error('Sign in required')
    return { uid, saved: collection(db, 'musicPreferences', uid, 'favorites') }
  }

  return {
    async page(filter, after) {
      const { uid, saved } = account()
      const favorites = filter === 'favorites'
      const key = favorites ? '' : filter.prefix.trim().toLowerCase()
      const request = favorites
        ? query(saved, orderBy(documentId()), ...(after ? [startAfter(after.id)] : []), limit(size + 1))
        : query(catalog, published,
          ...(filter.category ? [where('category', '==', filter.category)] : []),
          ...(key ? [where('key', '>=', key), where('key', '<=', key + '\u{10ffff}')] : []),
          orderBy('key'), orderBy(documentId()),
          ...(after ? [startAfter(after.key, after.id)] : []), limit(size + 1))
      const page = await getDocsFromServer(request)
      const rows = page.docs.slice(0, size)
      if (!rows.length) return { scores: [] }

      // Join only the visible IDs. Re-check publication even for previously saved scores.
      // A direct document-ID query can fail rules for the entire page if a score
      // has been withdrawn. Filter indexed metadata by publication and scoreId instead.
      const ids = where(favorites ? 'scoreId' : documentId(), 'in', rows.map(row => row.id))
      const related = await getDocsFromServer(favorites
        ? query(catalog, published, ids, limit(size))
        : query(saved, ids, limit(size)))
      const savedIds = new Set((favorites ? rows : related.docs).map(row => row.id))
      const visible = favorites ? related.docs.filter(row => savedIds.has(row.id)) : rows
      const scores = await Promise.all(visible.map(async row => ({
        id: row.id, title: row.get('title'), composer: row.get('composer'), category: row.get('category'),
        favorite: savedIds.has(row.id), download: await downloadStatus(uid, row.id),
      })))
      const last = rows.at(-1)
      const next = last && page.size > size
        ? { id: last.id, key: favorites ? undefined : last.get('key') } : undefined
      return { scores, next }
    },
    async setFavorite(id, save) {
      const ref = doc(account().saved, id)
      if (save) await setDoc(ref, { saved: true })
      else await deleteDoc(ref)
    },
  }
}
