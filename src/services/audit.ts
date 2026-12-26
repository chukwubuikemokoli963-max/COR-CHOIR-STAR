import { collection, doc, serverTimestamp, type Firestore, type DocumentReference, type DocumentData } from 'firebase/firestore'

// Firestore validates the actor, server time, target and action against the paired mutation.
export function logChange(db: Firestore, batch: { set(ref: DocumentReference, data: DocumentData): unknown }, actor: string | undefined,
  scope: string, target: string, action: string) {
  if (!actor) throw new Error('Sign in required')
  const entry = doc(collection(db, 'adminAudit'))
  batch.set(entry, { actor, scope, target, action, at: serverTimestamp() })
  return entry.id
}
