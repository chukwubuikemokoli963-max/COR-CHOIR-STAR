// One-time upgrade for synthetic, pre-board data in the demo emulator.
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, getDocsFromServer, limit, orderBy, query, startAfter, where, writeBatch,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'

export async function releaseLegacyAnnouncements() {
  const env = await initializeTestEnvironment({
    projectId: 'demo-cor-choir', firestore: { host: '127.0.0.1', port: 8080 },
  })
  try {
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore()
      const now = Date.now()
      let after: QueryDocumentSnapshot | undefined
      do {
        const page = await getDocsFromServer(query(collection(db, 'announcements'),
          where('published', '==', true), where('publishedAt', '<=', now), orderBy('publishedAt', 'desc'),
          ...(after ? [startAfter(after)] : []), limit(100)))
        const batch = writeBatch(db)
        for (const item of page.docs) {
          if (item.get('released') === undefined && Number.isSafeInteger(item.get('publishedAt'))) {
            batch.update(item.ref, { released: true })
          }
        }
        await batch.commit()
        after = page.size === 100 ? page.docs.at(-1) : undefined
      } while (after)
    })
  } finally {
    await env.cleanup()
  }
}

if (import.meta.main) await releaseLegacyAnnouncements()
