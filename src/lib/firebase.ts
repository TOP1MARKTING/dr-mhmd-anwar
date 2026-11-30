import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getAnalytics, isSupported } from 'firebase/analytics'

const firebaseConfig = {
  apiKey: 'AIzaSyD4dzCARrPmqnv7UxwuBuciS8zaSwpo808',
  authDomain: 'dr-mhmd-anwer.firebaseapp.com',
  projectId: 'dr-mhmd-anwer',
  storageBucket: 'dr-mhmd-anwer.firebasestorage.app',
  messagingSenderId: '143803531968',
  appId: '1:143803531968:web:72b94b05974299fb5c2325',
  measurementId: 'G-D7W5BQLSC8',
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)

/** Analytics اختياري — لا يكسر التطبيق لو غير مدعوم */
isSupported()
  .then((ok) => {
    if (ok) getAnalytics(app)
  })
  .catch(() => {
    /* ignore */
  })
