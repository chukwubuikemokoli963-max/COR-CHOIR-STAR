import type { Auth } from 'firebase/auth'
import { doc, getDocFromServer, runTransaction, type Firestore } from 'firebase/firestore'
import type { ProfileService } from './contracts'

export function profileService(auth: Auth, db: Firestore): ProfileService {
  function current() {
    const user = auth.currentUser
    if (!user) throw new Error('Sign in required')
    return user
  }
  return {
    async load() {
      const { uid, email } = current()
      const [profile, account, listing] = await Promise.all(
        ['profiles', 'accountStatus', 'directory'].map(path => getDocFromServer(doc(db, path, uid))),
      )
      if (account?.get('status') !== 'active') throw new Error('Inactive account')
      return {
        name: profile?.get('name') ?? listing?.get('name') ?? '',
        voice: profile?.get('voice') ?? listing?.get('voice') ?? '',
        avatar: profile?.get('avatar') ?? 'Initials',
        role: account.get('role') ?? 'member', status: account.get('status'),
        email: email ?? '', listed: !!listing?.exists(),
      }
    },
    async save({ name, voice, avatar }) {
      const { uid } = current()
      const row = doc(db, 'directory', uid)
      await runTransaction(db, async tx => {
        const listed = (await tx.get(row)).exists()
        tx.set(doc(db, 'profiles', uid), { name, voice, avatar })
        if (listed) tx.set(row, { name, voice, key: name.toLowerCase() })
      })
    },
  }
}
