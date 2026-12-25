import type { Auth } from 'firebase/auth'
import {
  collection, doc, documentId, getDocFromServer, getDocsFromServer, limit,
  orderBy, query, startAfter, where, type Firestore,
} from 'firebase/firestore'
import type { DirectoryService } from './contracts'

const pageSize = 10

export function directoryService(auth: Auth, db: Firestore): DirectoryService {
  return {
    async page({ voice, prefix }, after) {
      const key = prefix.trim().toLowerCase()
      const entries = await getDocsFromServer(query(
        collection(db, 'directory'),
        ...(voice ? [where('voice', '==', voice)] : []),
        ...(key ? [where('key', '>=', key), where('key', '<=', key + '\u{10ffff}')] : []),
        orderBy('key'), orderBy(documentId()),
        ...(after ? [startAfter(after.key, after.uid)] : []),
        limit(pageSize + 1),
      ))
      const last = entries.docs[pageSize - 1]
      return {
        members: entries.docs.slice(0, pageSize).map(item => ({
          uid: item.id, name: item.get('name'), voice: item.get('voice'),
        })),
        next: last && entries.size > pageSize ? { key: last.get('key'), uid: last.id } : undefined,
      }
    },
    isSelf: uid => auth.currentUser?.uid === uid,
    async email(uid) {
      const contact = await getDocFromServer(doc(db, 'directoryContacts', uid))
      if (!contact.exists() || contact.metadata.hasPendingWrites) throw new Error('Email unavailable')
      return contact.get('email')
    },
  }
}
