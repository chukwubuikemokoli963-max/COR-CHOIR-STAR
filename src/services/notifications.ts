import type { Auth } from 'firebase/auth'
import {
  collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy,
  query, setDoc, where, type Firestore,
} from 'firebase/firestore'
import { recentAnnouncements } from './announcements'
import { topics, type Inbox, type InboxItem, type NotificationService, type Preferences, type Topic, type Update } from './contracts'

const perTopic = 5
const defaults: Preferences = { announcements: true, rehearsals: true, events: true }

export function inboxItems(updates: Update[]): InboxItem[] {
  const unique = new Map<string, Update>()
  for (const item of updates) unique.set(item.topic + ':' + item.sourceId, item)
  return Array.from(unique.values(), update => {
    // A rescheduled item gets a new receipt without duplicating its current row.
    const id = [update.topic, update.time, update.sourceId].join(':')
    return { ...update, id, read: false }
  })
}

export function notificationService(auth: Auth, db: Firestore): NotificationService {
  function settings() {
    const user = auth.currentUser
    if (!user) throw new Error('Sign in required')
    return doc(db, 'notificationSettings', user.uid)
  }

  async function updates(topic: Topic, now: number): Promise<Update[]> {
    if (topic === 'announcements') {
      const posts = await recentAnnouncements(db, undefined, perTopic)
      return posts.map(post => ({ topic, sourceId: post.id, title: post.title, time: post.publishedAt }))
    }
    const results = await getDocsFromServer(query(collection(db, topic),
      where('published', '==', true), where('startsAt', '>=', now), orderBy('startsAt'), limit(perTopic)))
    return results.docs.map(row => ({
      topic, sourceId: row.id, time: row.get('startsAt'),
      title: row.get('title') || (topic === 'events' ? 'Choir event' : 'Choir rehearsal'),
    }))
  }

  async function load(): Promise<Inbox> {
    const owner = settings()
    const saved = await getDocFromServer(owner)
    const preferences = saved.exists() ? saved.data() as Preferences : defaults
    const now = Date.now()
    const enabled = topics.filter(topic => preferences[topic])
    const rows = (await Promise.all(enabled.map(topic => updates(topic, now)))).flat()
    const items = inboxItems(rows)
    if (!items.length) return { preferences, items }
    const receipts = await getDocsFromServer(query(collection(owner, 'receipts'),
      where(documentId(), 'in', items.map(item => item.id)), limit(perTopic * topics.length)))
    const seen = new Set(receipts.docs.filter(row => row.get('read')).map(row => row.id))
    return { preferences, items: items.map(item => ({ ...item, read: seen.has(item.id) })) }
  }

  return {
    load,
    async unreadCount() {
      return (await load()).items.filter(item => !item.read).length
    },
    async markRead(id, read = true) {
      await setDoc(doc(settings(), 'receipts', id), { read })
    },
    async savePreferences(value) {
      await setDoc(settings(), value)
    },
  }
}
