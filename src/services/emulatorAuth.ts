import { adminService } from './admin'
import { initializeApp } from 'firebase/app'
import {
  browserPopupRedirectResolver, browserSessionPersistence, connectAuthEmulator, createUserWithEmailAndPassword,
  GoogleAuthProvider, initializeAuth, inMemoryPersistence, onAuthStateChanged,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut,
} from 'firebase/auth'
import { connectFirestoreEmulator, doc, getDocFromServer, getFirestore, onSnapshot } from 'firebase/firestore'
import { profileService } from './profile'
import { mediaService } from './media'
import { notificationService } from './notifications'
import { announcementService } from './announcements'
import { eventService } from './events'
import { rehearsalService } from './rehearsals'
import { songService } from './songs'
import { libraryService } from './library'
import { directoryService } from './directory'
import { registrationService } from './registration'
import type { Dashboard, Services } from './contracts'

let services: Services | undefined

export function createEmulatorServices(): Services {
  if (services) return services
  const app = initializeApp({
    projectId: 'demo-cor-choir', apiKey: 'demo-only', authDomain: 'demo-cor-choir.firebaseapp.com',
  })
  const auth = initializeAuth(app, {
    persistence: typeof window === 'undefined' ? inMemoryPersistence : [browserSessionPersistence, inMemoryPersistence],
  })
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const media = mediaService(auth, db)
  const revoke = () => { void media.revoke().catch(() => console.warn('Unable to clear local downloads')) }
  services = {
    storage: media.storage,
    admin: adminService(auth, db),
    registration: registrationService(auth, db),
    directory: directoryService(auth, db),
    library: libraryService(auth, db),
    songs: songService(db),
    rehearsals: rehearsalService(db),
    events: eventService(db),
    announcements: announcementService(auth, db),
    notifications: notificationService(auth, db),
    profile: profileService(auth, db),
    dashboard: {
      async load() {
        const snapshot = await getDocFromServer(doc(db, 'dashboard/home'))
        return snapshot.exists() ? snapshot.data() as Dashboard : null
      },
    },
    auth: {
      async createAccount(email, password) {
        await createUserWithEmailAndPassword(auth, email, password)
      },
      observe(listener) {
        return onAuthStateChanged(auth, user => {
          // An external sign-out or replacement must also invalidate the prior cache.
          void media.accountChanged(user?.uid)?.catch(() => console.warn('Unable to clear local downloads'))
          listener(user && { uid: user.uid, emailVerified: user.emailVerified })
        }, () => listener(null))
      },
      async signIn(email, password) {
        await signInWithEmailAndPassword(auth, email, password)
      },
      async signInWithGoogle() {
        const google = new GoogleAuthProvider()
        google.setCustomParameters({ prompt: 'select_account' })
        await signInWithPopup(auth, google, browserPopupRedirectResolver)
      },
      async resetPassword(email) {
        try {
          await sendPasswordResetEmail(auth, email)
        } catch (error) {
          // Give the same confirmation whether or not the address is registered.
          if ((error as { code?: string }).code !== 'auth/user-not-found') throw error
        }
      },
      async signOut() {
        try {
          await media.revoke()
        } catch {
          if (typeof window !== 'undefined') window.alert('Could not erase downloads. Clear site data on this device.')
        } finally {
          await signOut(auth)
        }
      },
    },
    data: {
      observeAccess(uid, listener) {
        const ref = doc(db, 'accountStatus', uid)
        return onSnapshot(ref, { includeMetadataChanges: true }, snapshot => {
          if (auth.currentUser?.uid !== uid) return
          // Wait for the server before transitioning from the application form.
          if (snapshot.metadata.hasPendingWrites) return
          if (snapshot.metadata.fromCache) {
            listener('unavailable')
            return
          }
          if (snapshot.get('status') === 'active') media.verify(uid)
          else revoke()
          if (!snapshot.exists()) {
            listener('unregistered')
            return
          }
          const status: unknown = snapshot.get('status')
          switch (status) {
            case 'active':
              listener(status, snapshot.get('role') === 'administrator')
              break
            case 'pending':
            case 'suspended':
              listener(status)
              break
            case 'deactivated':
              listener(snapshot.get('rejected') === true ? 'rejected' : status)
              break
            default:
              listener('unavailable')
          }
        }, () => {
          if (auth.currentUser?.uid !== uid) return
          revoke()
          listener('unavailable')
        })
      },
    },
  }
  return services
}
