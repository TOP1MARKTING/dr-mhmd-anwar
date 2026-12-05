import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { auth } from '../lib/firebase'
import { startPatientsSync, stopPatientsSync } from './patients'

type Listener = () => void
const listeners = new Set<Listener>()

export interface Session {
  uid: string
  email: string
  username: string
  loggedInAt: string
}

let ready = false
let session: Session | null = null

function emit(): void {
  listeners.forEach((l) => l())
}

function toSession(user: User): Session {
  const email = user.email ?? ''
  return {
    uid: user.uid,
    email,
    username: email.split('@')[0] || email || user.uid,
    loggedInAt: new Date().toISOString(),
  }
}

/** يحول اسم مستخدم بسيط إلى بريد مشروع Firebase */
export function toEmail(input: string): string {
  const v = input.trim()
  if (!v) return ''
  if (v.includes('@')) return v
  return `${v}@dr-mhmd-anwer.firebaseapp.com`
}

// لو Firebase اتأخر (شبكة بطيئة) الشاشة متعلّقش للأبد — نعرض الدخول،
// ولما يرد Firebase بعد كده الجلسة بتتحدّث لوحدها
const readyTimer = window.setTimeout(() => {
  if (!ready) {
    ready = true
    emit()
  }
}, 6000)

onAuthStateChanged(auth, (user) => {
  window.clearTimeout(readyTimer)
  ready = true
  if (user) {
    session = toSession(user)
    startPatientsSync()
  } else {
    session = null
    stopPatientsSync()
  }
  emit()
})

export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSession(): Session | null {
  return session
}

export function isAuthReady(): boolean {
  return ready
}

export function isLoggedIn(): boolean {
  return session !== null
}

export async function login(
  username: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = toEmail(username)
  const p = password
  if (!email || !p) return { ok: false, error: 'أدخل اسم المستخدم وكلمة المرور' }

  try {
    await signInWithEmailAndPassword(auth, email, p)
    return { ok: true }
  } catch (err) {
    const code = (err as { code?: string })?.code ?? ''
    console.error('login failed', code, err)
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return { ok: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }
    }
    if (code === 'auth/too-many-requests') {
      return { ok: false, error: 'محاولات كثيرة — حاول لاحقاً' }
    }
    if (code === 'auth/invalid-email') {
      return { ok: false, error: 'صيغة البريد غير صحيحة' }
    }
    if (code === 'auth/unauthorized-domain') {
      return { ok: false, error: 'الدومين غير مسموح في Firebase Auth — أضف clinic.vercel.app' }
    }
    if (code === 'auth/network-request-failed') {
      return { ok: false, error: 'مشكلة شبكة — تحقق من الإنترنت وحاول مرة أخرى' }
    }
    if (code === 'auth/operation-not-allowed') {
      return { ok: false, error: 'تسجيل الدخول بالإيميل غير مفعّل في Firebase' }
    }
    return { ok: false, error: 'تعذر تسجيل الدخول — تحقق من الاتصال وFirebase Auth' }
  }
}

export async function logout(): Promise<void> {
  await signOut(auth)
}
