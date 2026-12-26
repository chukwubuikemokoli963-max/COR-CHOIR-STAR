import type { Auth } from 'firebase/auth'
import { logChange } from './audit'
import {
  writeBatch, collection, doc, documentId, getDocFromServer, getDocsFromServer, limit,
  orderBy, query, startAfter, where, type Firestore,
} from 'firebase/firestore'
import type { Announcement, AnnouncementCursor, AnnouncementService } from './contracts'
import { validId } from './schedule'

export async function recentAnnouncements(db: Firestore, after?: AnnouncementCursor, size = 11) {
  const rows = await getDocsFromServer(query(collection(db, 'announcements'),
    where('published', '==', true), where('released', '==', true),
    orderBy('publishedAt', 'desc'), orderBy(documentId(), 'desc'),
    ...(after ? [startAfter(after.publishedAt, after.id)] : []), limit(size)))
  return rows.docs.map(row => ({
    id: row.id, title: row.get('title'), body: row.get('body'), publishedAt: row.get('publishedAt'),
  }))
}

export function announcementService(auth: Auth, db: Firestore): AnnouncementService {
  const pin = doc(db, 'announcementBoard/pin')
  async function loadItem(id: string): Promise<Announcement> {
    if (!validId(id)) throw new Error('Invalid announcement')
    const item = await getDocFromServer(doc(db, 'announcements', id))
    if (!item.exists()) throw new Error('Unavailable')
    return { id, title: item.get('title'), body: item.get('body'), publishedAt: item.get('publishedAt') }
  }

  return {
    async page(after) {
      const [pointer, rows] = await Promise.all([getDocFromServer(pin), recentAnnouncements(db, after)])
      const id = pointer.get('id')
      // One extra row for the pinned item and one for lookahead.
      const regular = rows.filter(row => row.id !== id)
      const items = regular.slice(0, 9)
      const last = items.at(-1)
      let pinned = after ? undefined : rows.find(row => row.id === id)
      if (!after && validId(id) && !pinned) {
        try {
          pinned = await loadItem(id)
        } catch (error) {
          // A withdrawn pin must not hide the rest of the board.
          if ((error as { code?: string }).code !== 'permission-denied') throw error
        }
      }
      return { items, pinned, next: regular.length > 9 && last ? { id: last.id, publishedAt: last.publishedAt } : undefined }
    },
    async load(id) {
      const [item, pointer] = await Promise.all([loadItem(id), getDocFromServer(pin)])
      return { item, pinned: pointer.get('id') === id }
    },
    async publish(title, body) {
      const ref = doc(collection(db, 'announcements'))
      const batch = writeBatch(db)
      batch.set(ref, {
        auditId: logChange(db, batch, auth.currentUser?.uid, 'announcements', ref.id, 'published'),
        title: title.trim(), body: body.trim(), published: true, released: true, publishedAt: Date.now(),
      })
      await batch.commit()
      return ref.id
    },
    async pin(id) {
      const batch = writeBatch(db)
      const auditId = logChange(db, batch, auth.currentUser?.uid, 'announcementBoard', 'pin', id ? 'pinned ' + id : 'cleared')
      batch.set(pin, { id, auditId })
      await batch.commit()
    },
  }
}
