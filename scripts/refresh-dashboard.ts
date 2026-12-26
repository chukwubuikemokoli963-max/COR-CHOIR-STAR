// Local demo project only. Never import this privileged tool into the app.
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, doc, getCountFromServer, getDocFromServer, getDocsFromServer, limit,
  orderBy, query, setDoc, where,
} from 'firebase/firestore'
import type { Dashboard } from '../src/services/contracts'

export async function refreshDashboard() {
  const env = await initializeTestEnvironment({
    projectId: 'demo-cor-choir', firestore: { host: '127.0.0.1', port: 8080 },
  })
  try {
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore()
      const now = Date.now()
      const published = where('published', '==', true)
      const upcoming = where('startsAt', '>=', now)
      const [members, scores, events, rehearsals, announcements, scripture] = await Promise.all([
        getCountFromServer(query(collection(db, 'accountStatus'), where('status', '==', 'active'))),
        getCountFromServer(query(collection(db, 'scores'), published)),
        getCountFromServer(query(collection(db, 'events'), published, upcoming)),
        getDocsFromServer(query(collection(db, 'rehearsals'), published, upcoming, orderBy('startsAt'), limit(1))),
        getDocsFromServer(query(collection(db, 'announcements'), published,
          where('publishedAt', '<=', now), orderBy('publishedAt', 'desc'), limit(1))),
        getDocFromServer(doc(db, 'dashboard/verse')),
      ])
      const next = rehearsals.docs[0]
      const notice = announcements.docs[0]
      const summary: Dashboard = {
        activeMembers: members.data().count, scores: scores.data().count, upcomingEvents: events.data().count,
        refreshedAt: now,
        rehearsal: next ? { title: next.get('title'), venue: next.get('venue'), startsAt: next.get('startsAt') } : null,
        announcement: notice && notice.get('released') !== false ? { title: notice.get('title'), body: notice.get('body') } : null,
        scripture: scripture.exists() ? { reference: scripture.get('reference'), verse: scripture.get('verse') } : null,
      }
      await setDoc(doc(db, 'dashboard/home'), summary)
    })
  } finally {
    await env.cleanup()
  }
}

if (import.meta.main) await refreshDashboard()
