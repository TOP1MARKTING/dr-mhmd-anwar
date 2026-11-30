import { lazy, Suspense } from 'preact/compat'
import { useCallback } from 'preact/hooks'
import { useRoute } from './hooks/useRoute'
import { useAuth, useAuthReady } from './hooks/useAuth'
import { PatientsList } from './pages/PatientsList'
import { LoginPage } from './pages/LoginPage'
import { logout } from './store/auth'

const PatientPage = lazy(() => import('./pages/PatientPage'))

export function App() {
  const ready = useAuthReady()
  const session = useAuth()
  const { route, navigate } = useRoute()

  const openPatient = useCallback((id: string) => navigate({ name: 'patient', id }), [navigate])
  const goHome = useCallback(() => navigate({ name: 'list' }), [navigate])
  const onLogout = useCallback(() => {
    void logout().then(() => navigate({ name: 'list' }))
  }, [navigate])

  if (!ready) {
    return (
      <div class="flex min-h-dvh items-center justify-center text-muted" aria-busy="true">
        جاري الاتصال...
      </div>
    )
  }

  if (!session) {
    return <LoginPage onSuccess={goHome} />
  }

  if (route.name === 'patient') {
    return (
      <Suspense
        fallback={
          <div class="flex min-h-dvh items-center justify-center text-muted" aria-busy="true">
            جاري التحميل...
          </div>
        }
      >
        <PatientPage id={route.id} onBack={goHome} />
      </Suspense>
    )
  }

  return <PatientsList onOpenPatient={openPatient} onLogout={onLogout} />
}
