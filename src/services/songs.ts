import {
  collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, where, type Firestore,
} from 'firebase/firestore'
import { materials, type SongService } from './contracts'

export function assertScoreId(id: string) {
  if (!id || id.includes('/') || id === '.' || id === '..') throw new Error('Invalid score')
}

export function songService(db: Firestore): SongService {
  return {
    async load(id) {
      assertScoreId(id)
      const [score, details] = await Promise.all([
        getDocFromServer(doc(db, 'scores', id)),
        getDocFromServer(doc(db, 'songDetails', id)),
      ])
      if (!score.exists()) throw new Error('Score unavailable')
      const files = details.get('materials')
      return {
        id, title: score.get('title'), category: score.get('category'), composer: score.get('composer'),
        arranger: details.get('arranger'), voicing: details.get('voicing'), lyrics: details.get('lyrics'),
        available: materials.filter(kind => Array.isArray(files) && files.includes(kind)),
      }
    },
    async history(id) {
      assertScoreId(id)
      const result = await getDocsFromServer(query(collection(db, 'events'),
        where('published', '==', true), where('performedScoreIds', 'array-contains', id),
        where('startsAt', '<=', Date.now()), orderBy('startsAt', 'desc'), limit(10)))
      return result.docs.map(event => ({
        id: event.id, title: event.get('title'), venue: event.get('venue'), startsAt: event.get('startsAt'),
      }))
    },
  }
}
