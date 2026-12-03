import { lazy, Suspense } from 'preact/compat'
import { useCallback, useEffect } from 'preact/hooks'
import { useRoute } from './hooks/useRoute'
import { useAuth, useAuthReady } from './hooks/useAuth'
import { logout } from './store/auth'

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const PatientsList = lazy(() =>
  import('./pages/PatientsList').then((m) => ({ default: m.PatientsList })),
)
const PatientPage = lazy(() => import('./pages/PatientPage'))

function Loading() {
  return (
    <div class="flex min-h-dvh items-center justify-center text-muted" aria-busy="true">
      جاري الاتصال...
    </div>
  )
}

export function App() {
  const ready = useAuthReady()
  const session = useAuth()
  const { route, navigate } = useRoute()

  const openPatient = useCallback((id: string) => navigate({ name: 'patient', id }), [navigate])
  const goHome = useCallback(() => navigate({ name: 'list' }), [navigate])
  const onLogout = useCallback(() => {
    void logout().then(() => navigate({ name: 'list' }))
  }, [navigate])

  // After the first paint, warm the patient-page chunk so opening a
  // patient feels instant. Low priority — never blocks the list.
  useEffect(() => {
    if (!session) return
    const warm = () => {
      import('./pages/PatientPage').catch(() => {})
    }
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warm, { timeout: 2500 })
      return () => w.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(warm, 1200)
    return () => window.clearTimeout(t)
  }, [session])

  if (!ready) {
    return <Loading />
  }

  if (!session) {
    return (
      <Suspense fallback={<Loading />}>
        <LoginPage onSuccess={goHome} />
      </Suspense>
    )
  }

  if (route.name === 'patient') {
    return (
      <Suspense fallback={<Loading />}>
        <PatientPage id={route.id} onBack={goHome} />
      </Suspense>
    )
  }

  return (
    <Suspense fallback={<Loading />}>
      <PatientsList onOpenPatient={openPatient} onLogout={onLogout} />
    </Suspense>
  )
}
