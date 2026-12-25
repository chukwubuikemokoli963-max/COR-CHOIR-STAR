import {
  collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where, type Firestore,
} from 'firebase/firestore'
import { readSchedule, validId } from './schedule'
import type { RehearsalService } from './contracts'

const pageSize = 10

function scoreIds(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter(validId))]
}

export function rehearsalService(db: Firestore): RehearsalService {
  const published = where('published', '==', true)
  return {
    async load(id) {
      if (!validId(id)) throw new Error('Invalid rehearsal ID')
      const [item, plan] = await Promise.all([
        getDocFromServer(doc(db, 'rehearsals', id)),
        getDocFromServer(doc(db, 'rehearsalDetails', id)),
      ])
      if (!item.exists()) throw new Error('Rehearsal unavailable')
      return {
        id, title: item.get('title'), startsAt: item.get('startsAt'), venue: item.get('venue'),
        scoreIds: scoreIds(item.get('scoreIds')), schedule: readSchedule(plan.get('schedule')),
        notes: typeof plan.get('notes') === 'string' ? plan.get('notes') : '',
      }
    },
    async page(period, now, after) {
      const past = period === 'Past'
      const order = past ? 'desc' : 'asc'
      const result = await getDocsFromServer(query(collection(db, 'rehearsals'), published,
        where('startsAt', past ? '<' : '>=', now), orderBy('startsAt', order), orderBy(documentId(), order),
        ...(after ? [startAfter(after.startsAt, after.id)] : []), limit(pageSize + 1)))
      const items = result.docs.slice(0, pageSize).map(row => ({
        id: row.id, startsAt: row.get('startsAt'), title: row.get('title'),
        venue: row.get('venue'), scoreIds: scoreIds(row.get('scoreIds')),
      }))
      const last = items.at(-1)
      const next = result.size > pageSize && last ? { id: last.id, startsAt: last.startsAt } : undefined
      return { items, next }
    },
    async music(ids) {
      if (!ids.length) return []
      const results = await getDocsFromServer(query(collection(db, 'scores'), published,
        where('scoreId', 'in', ids), limit(pageSize)))
      const titles = new Map(results.docs.map(row => [row.id, row.get('title')]))
      return ids.flatMap(id => titles.has(id) ? [{ id, title: titles.get(id) }] : [])
    },
  }
}
