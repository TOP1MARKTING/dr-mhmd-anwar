import { lazy, Suspense } from 'preact/compat'
import { useCallback, useEffect, useState } from 'preact/hooks'
import { useRoute } from './hooks/useRoute'
import { useAuth, useAuthReady } from './hooks/useAuth'
import { logout } from './store/auth'
import { runFullExcelBackup, shouldForceMonthlyBackup } from './store/backup'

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

function BackupGate({
  busy,
  error,
  onRun,
}: {
  busy: boolean
  error: string | null
  onRun: () => void
}) {
  return (
    <div class="flex min-h-dvh items-center justify-center bg-bg px-3 py-4">
      <div class="card w-full max-w-md rounded-2xl p-4 sm:p-5">
        <h2 class="m-0 text-lg font-bold text-ink">تنزيل النسخة الشهرية إلزامي</h2>
        <p class="mb-0 mt-2 text-sm text-muted">
          عشان حماية بيانات العيادة، لازم تنزيل نسخة Excel كاملة أول يوم في الشهر قبل فتح النظام.
        </p>
        {error && <p class="mb-0 mt-2 rounded-xl bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
        <button
          type="button"
          class="btn btn-primary mt-3 w-full !min-h-11"
          disabled={busy}
          onClick={onRun}
        >
          {busy ? 'جاري تجهيز الملف...' : 'تنزيل النسخة الاحتياطية الآن'}
        </button>
      </div>
    </div>
  )
}

export function App() {
  const ready = useAuthReady()
  const session = useAuth()
  const { route, navigate } = useRoute()
  const [checkingBackup, setCheckingBackup] = useState(true)
  const [backupRequired, setBackupRequired] = useState(false)
  const [backupBusy, setBackupBusy] = useState(false)
  const [backupError, setBackupError] = useState<string | null>(null)

  const openPatient = useCallback((id: string) => navigate({ name: 'patient', id }), [navigate])
  const goHome = useCallback(() => navigate({ name: 'list' }), [navigate])
  const onLogout = useCallback(() => {
    void logout().then(() => navigate({ name: 'list' }))
  }, [navigate])

  const checkBackupGate = useCallback(async () => {
    if (!session) {
      setCheckingBackup(false)
      setBackupRequired(false)
      setBackupError(null)
      return
    }
    setCheckingBackup(true)
    try {
      const required = await shouldForceMonthlyBackup(session)
      setBackupRequired(required)
      setBackupError(null)
    } catch {
      setBackupRequired(false)
      setBackupError(null)
    } finally {
      setCheckingBackup(false)
    }
  }, [session])

  const runBackup = useCallback(async () => {
    if (!session) throw new Error('no-session')
    setBackupBusy(true)
    setBackupError(null)
    try {
      const result = await runFullExcelBackup(session)
      await checkBackupGate()
      return { fileName: result.fileName }
    } catch (err) {
      console.error('backup failed', err)
      const msg = err instanceof Error ? err.message : 'unknown'
      setBackupError('تعذر تجهيز النسخة: ' + msg)
      throw err
    } finally {
      setBackupBusy(false)
    }
  }, [checkBackupGate, session])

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

  useEffect(() => {
    void checkBackupGate()
  }, [checkBackupGate])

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

  if (checkingBackup) return <Loading />
  if (backupRequired) {
    return <BackupGate busy={backupBusy} error={backupError} onRun={() => void runBackup()} />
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
      <PatientsList
        onOpenPatient={openPatient}
        onLogout={onLogout}
        onManualBackup={runBackup}
        backupBusy={backupBusy}
      />
    </Suspense>
  )
}
