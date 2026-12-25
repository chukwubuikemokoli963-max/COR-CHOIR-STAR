import {
  collection, documentId, getDocsFromServer, limit, orderBy, query, startAfter, where, type Firestore,
} from 'firebase/firestore'
import type { EventService } from './contracts'
import { eventRange } from './eventDates'

const pageSize = 9

export function eventService(db: Firestore): EventService {
  return {
    async page(filter, now, after) {
      const { from, until } = eventRange(filter, now)
      if (from >= until) return { items: [] }
      const direction = filter.period === 'Past' ? 'desc' : 'asc'
      const result = await getDocsFromServer(query(collection(db, 'events'),
        where('published', '==', true),
        ...(filter.type ? [where('type', '==', filter.type)] : []),
        ...(Number.isFinite(from) ? [where('startsAt', '>=', from)] : []),
        ...(Number.isFinite(until) ? [where('startsAt', '<', until)] : []),
        orderBy('startsAt', direction), orderBy(documentId(), direction),
        ...(after ? [startAfter(after.startsAt, after.id)] : []), limit(pageSize + 1)))
      const items = result.docs.slice(0, pageSize).map(row => ({
        id: row.id, title: row.get('title') || 'Choir event', type: row.get('type') || '',
        startsAt: row.get('startsAt'), venue: row.get('venue') || '',
      }))
      const last = items.at(-1)
      const next = result.size > pageSize && last ? { id: last.id, startsAt: last.startsAt } : undefined
      return { items, next }
    },
  }
}
