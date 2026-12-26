import type { Auth } from 'firebase/auth'
import {
  collection, doc, documentId, getDocsFromServer, limit, orderBy, query, runTransaction, startAfter, where,
  type Firestore, type QueryDocumentSnapshot,
} from 'firebase/firestore'
import type { AdminArea, AdminPage, AdminService, ManagedRecord } from './contracts'
import { logChange } from './audit'

export function adminService(auth: Auth, db: Firestore): AdminService {
  async function page(area: AdminArea, cursor?: QueryDocumentSnapshot): Promise<AdminPage> {
    const order = area === 'adminAudit' ? orderBy('at', 'desc')
      : area === 'accountStatus' ? orderBy('role') : orderBy(documentId())
    const result = await getDocsFromServer(query(collection(db, area), order,
      ...(cursor ? [startAfter(cursor)] : []), limit(10)))
    const items = result.docs.slice(0, 9)
    const names = new Map<string, string>()
    if (area === 'accountStatus' && items.length) {
      const listed = await getDocsFromServer(query(collection(db, 'directory'),
        where(documentId(), 'in', items.map(row => row.id)), limit(9)))
      listed.forEach(row => names.set(row.id, row.get('name')))
    }
    const rows = items.map((row): ManagedRecord => {
      const id = row.id
      const revision = row.get('auditId')
      if (area === 'adminAudit') return {
        area, id, actor: row.get('actor'), action: row.get('action'), scope: row.get('scope'),
        target: row.get('target'), at: row.get('at').toMillis(),
      }
      if (area === 'accountStatus') return {
        area, id, revision, self: auth.currentUser?.uid === id, name: names.get(id) || 'Unlisted account',
        role: row.get('role'), status: row.get('status'),
      }
      return {
        area, id, revision, title: row.get('title') || '', published: row.get('published') === true,
        composer: row.get('composer'), category: row.get('category'), type: row.get('type'),
        startsAt: row.get('startsAt'), venue: row.get('venue'),
      }
    })
    return { rows, next: result.size === 10 ? () => page(area, items.at(-1)) : undefined }
  }
  return {
    page,
    async access(member, change) {
      const ref = doc(db, 'accountStatus', member.id)
      await runTransaction(db, async tx => {
        const current = await tx.get(ref)
        if (current.get('role') !== member.role || current.get('status') !== member.status ||
            current.get('auditId') !== member.revision) throw new Error('Refresh member')
        const auditId = logChange(db, tx, auth.currentUser?.uid, 'accountStatus', member.id, change.status + ' ' + change.role)
        tx.update(ref, { ...change, auditId })
        if (member.status === 'active' && change.status !== 'active') {
          tx.delete(doc(db, 'directory', member.id))
          tx.delete(doc(db, 'directoryContacts', member.id))
        }
      })
    },
    async save(area, data, previous) {
      const ref = previous ? doc(db, area, previous.id) : doc(collection(db, area))
      await runTransaction(db, async tx => {
        if (previous) {
          const current = await tx.get(ref)
          if (!current.exists() || current.get('auditId') !== previous.revision) throw new Error('Refresh entry')
        }
        const auditId = logChange(db, tx, auth.currentUser?.uid, area, ref.id, data.published ? 'published' : 'draft')
        const index = area === 'scores' ? { key: data.title.toLowerCase(), scoreId: ref.id } : {}
        // Preserve linked repertoire, programmes, lyrics and existing media permissions.
        tx.set(ref, { ...data, ...index, auditId }, { merge: true })
      })
    },
  }
}
