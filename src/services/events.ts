import {
  collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where, type Firestore,
} from 'firebase/firestore'
import { publishedMusic, scoreIds } from './repertoire'
import { readProgramme, validId } from './schedule'
import type { EventService } from './contracts'
import { eventRange } from './eventDates'

const pageSize = 9

export function eventService(db: Firestore): EventService {
  return {
    async load(id) {
      if (!validId(id)) throw new Error('Invalid event ID')
      const [event, details] = await Promise.all([
        getDocFromServer(doc(db, 'events', id)),
        getDocFromServer(doc(db, 'eventDetails', id)),
      ])
      const start = event.get('startsAt')
      const end = event.get('endsAt')
      if (!event.exists() || !Number.isSafeInteger(start) || Math.abs(start) > 8.64e15) {
        throw new Error('Event unavailable')
      }
      return {
        id, title: event.get('title') || 'Choir event', type: event.get('type') || '',
        startsAt: start, venue: event.get('venue') || '',
        endsAt: Number.isSafeInteger(end) && end > start && end <= 8.64e15 ? end : undefined,
        description: typeof details.get('description') === 'string' ? details.get('description') : '',
        programme: readProgramme(details.get('programme')),
        scoreIds: scoreIds(details.get('scoreIds') ?? event.get('performedScoreIds')),
      }
    },
    music: ids => publishedMusic(db, ids),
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
