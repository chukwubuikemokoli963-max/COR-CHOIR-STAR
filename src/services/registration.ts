import { logChange } from './audit'
import type { Auth } from 'firebase/auth'
import {
  collection, doc, limit, onSnapshot, query, serverTimestamp, where, writeBatch, type Firestore,
} from 'firebase/firestore'
import type { RegistrationService } from './contracts'

export function registrationService(auth: Auth, db: Firestore): RegistrationService {
  return {
    email: () => auth.currentUser?.email ?? null,
    async apply({ name, voice, consent, listed }) {
      const user = auth.currentUser
      if (!user?.email || !consent) throw new Error('Email and consent required')
      const batch = writeBatch(db)
      batch.set(doc(db, 'registrations', user.uid), {
        name: name.trim(), voice, email: user.email, decision: 'pending',
        consent, listed, consentVersion: 'membership-v1', submittedAt: serverTimestamp(),
      })
      batch.set(doc(db, 'accountStatus', user.uid), { status: 'pending' })
      await batch.commit()
    },
    observePending(listener) {
      const pending = query(collection(db, 'registrations'), where('decision', '==', 'pending'), limit(20))
      return onSnapshot(pending, { includeMetadataChanges: true }, snapshot => {
        if (snapshot.metadata.fromCache) return listener(null)
        if (snapshot.metadata.hasPendingWrites) return
        listener(snapshot.docs.map(item => ({
          listed: item.get('listed') === true, uid: item.id, name: item.get('name'), email: item.get('email'), voice: item.get('voice'),
        })))
      }, () => listener(null))
    },
    async review(item, decision) {
      const { uid, name, voice, email, listed } = item
      const reviewer = auth.currentUser
      if (!reviewer) throw new Error('Sign in required')
      const batch = writeBatch(db)
      batch.update(doc(db, 'registrations', uid), {
        auditId: logChange(db, batch, reviewer.uid, 'registrations', uid, decision),
        decision, reviewedBy: reviewer.uid, reviewedAt: serverTimestamp(),
      })
      batch.set(doc(db, 'accountStatus', uid), decision === 'approved'
        ? { status: 'active', role: 'member' }
        : { status: 'deactivated', rejected: true })
      if (decision === 'approved') {
        batch.set(doc(db, 'profiles', uid), { name, voice, avatar: 'Initials' })
      }
      if (decision === 'approved' && listed) {
        batch.set(doc(db, 'directory', uid), { name, voice, key: name.toLowerCase() })
        batch.set(doc(db, 'directoryContacts', uid), { email })
      }
      await batch.commit()
    },
  }
}
