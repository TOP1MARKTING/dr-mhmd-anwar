import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'
const firebaseConfig = {
  apiKey: 'AIzaSyD4dzCARrPmqnv7UxwuBuciS8zaSwpo808',
  authDomain: 'dr-mhmd-anwer.firebaseapp.com',
  projectId: 'dr-mhmd-anwer',
  messagingSenderId: '143803531968',
  appId: '1:143803531968:web:72b94b05974299fb5c2325',
  measurementId: 'G-D7W5BQLSC8',
}

export const app: FirebaseApp = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig)
export const auth: Auth = getAuth(app)

// Firestore is loaded lazily (see getDb) so the login screen
// never pays for its ~500KB SDK.
let dbPromise: Promise<Firestore> | null = null

export function getDb(): Promise<Firestore> {
  if (!dbPromise) {
    dbPromise = import('firebase/firestore').then(async (fs) => {
      const { initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager } = fs
      try {
        return initializeFirestore(app, {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        })
      } catch {
        // HMR / double init: return the existing instance.
        try {
          return getFirestore(app)
        } catch {
          return initializeFirestore(app, {})
        }
      }
    })
  }
  return dbPromise
}

/** Load the Firestore SDK in the background without initializing a db yet. */
export function warmFirestore(): void {
  void import('firebase/firestore').catch(() => {})
}