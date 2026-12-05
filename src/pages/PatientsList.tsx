import { useCallback, useMemo, useState } from 'preact/hooks'
import { lazy, Suspense } from 'preact/compat'
import { TopBar } from '../components/TopBar'
import { PatientCard } from '../components/PatientCard'
import { EmptyState } from '../components/EmptyState'
import type { PatientFormValues } from '../components/PatientForm'
import { Toast } from '../components/Toast'

const PatientForm = lazy(() =>
  import('../components/PatientForm').then((m) => ({ default: m.PatientForm })),
)
import { IconPlus, IconUsers } from '../icons'
import { useDebounced, usePatients } from '../hooks/usePatients'
import { addPatient, filterPatients, getPatients, type VisitFilter } from '../store/patients'

const PAGE = 20

const FILTERS: { id: VisitFilter; label: string }[] = [
  { id: 'today', label: 'النهاردة' },
  { id: 'all', label: 'الكل' },
]

interface Props {
  onOpenPatient: (id: string) => void
  onLogout?: () => void
  onManualBackup?: () => Promise<{ fileName: string }>
  backupBusy?: boolean
}

export function PatientsList({ onOpenPatient, onLogout, onManualBackup, backupBusy = false }: Props) {
  const patients = usePatients()
  const [query, setQuery] = useState('')
  const debounced = useDebounced(query, 150)
  const [visitFilter, setVisitFilter] = useState<VisitFilter>('today')
  const [visible, setVisible] = useState(PAGE)
  const [formOpen, setFormOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  // زرار التنزيل يظهر يوم 1 من الشهر فقط
  const isMonthStart = new Date().getDate() === 1

  const filtered = useMemo(() => {
    void patients
    return filterPatients(debounced, visitFilter)
  }, [debounced, patients, visitFilter])

  const slice = filtered.slice(0, visible)
  const hasMore = filtered.length > visible

  const openAdd = useCallback(() => setFormOpen(true), [])
  const closeForm = useCallback(() => setFormOpen(false), [])

  const onSave = useCallback(async (values: PatientFormValues) => {
    try {
      const dup = getPatients().find(
        (p) => p.phone && values.phone && p.phone === values.phone && p.name.toLowerCase() === values.name.toLowerCase(),
      )
      if (
        dup &&
        !window.confirm(`يوجد مريض مسجل بنفس الاسم والتليفون: ${dup.name}\nهل تريد إضافة نسخة جديدة؟`)
      ) {
        return
      }
      await addPatient(values)
      setFormOpen(false)
      setToast('تم إضافة المريض')
      setQuery('')
      setVisitFilter('today')
      setVisible(PAGE)
    } catch {
      setToast('تعذر الحفظ — تحقق من اتصال Firebase')
    }
  }, [])

  const onSearch = useCallback((v: string) => {
    setQuery(v)
    setVisible(PAGE)
  }, [])

  const onDownloadBackup = useCallback(() => {
    if (!onManualBackup) return
    void onManualBackup()
      .then((r) => setToast(`تم تنزيل النسخة: ${r.fileName}`))
      .catch((err) => {
        console.error('manual backup failed', err)
        setToast('تعذر تنزيل النسخة الاحتياطية')
      })
  }, [onManualBackup])

  const title =
    visitFilter === 'today'
      ? 'مواعيد النهاردة'
      : debounced
        ? 'نتائج البحث'
        : 'كل المرضى'

  return (
    <div class="pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-8">
      <TopBar search={query} onSearch={onSearch} onAdd={openAdd} onLogout={onLogout} />

      <main class="mx-auto max-w-6xl px-2.5 py-2.5 sm:px-4 sm:py-4">
        <div
          class="mb-2.5 flex justify-center gap-1.5 sm:mb-4 sm:gap-2"
          role="tablist"
          aria-label="فلتر الزيارات"
        >
          {FILTERS.map((f) => {
            const active = visitFilter === f.id
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                class={`btn !min-h-10 shrink-0 !rounded-full !px-4 text-xs sm:!min-h-11 sm:!px-5 sm:text-sm ${
                  active ? 'btn-primary' : 'bg-white text-muted ring-1 ring-slate-200'
                }`}
                onClick={() => {
                  setVisitFilter(f.id)
                  setVisible(PAGE)
                }}
              >
                {f.label}
              </button>
            )
          })}
        </div>

        <div class="mb-2.5 flex items-center justify-between gap-2 sm:mb-4 sm:gap-3">
          <p class="m-0 text-xs text-muted sm:text-sm">{title}</p>
          <div class="flex items-center gap-1.5">
            {isMonthStart && onManualBackup && (
              <button
                type="button"
                class="btn btn-ghost !min-h-8 !rounded-full !px-2.5 text-[10px] ring-1 ring-slate-200 sm:!min-h-9 sm:text-xs"
                disabled={backupBusy}
                onClick={onDownloadBackup}
              >
                {backupBusy ? 'جاري التجهيز...' : 'تنزيل نسخة Excel'}
              </button>
            )}
            <span class="inline-flex min-h-7 items-center rounded-full bg-accent/60 px-2.5 text-[10px] font-bold text-ink sm:min-h-8 sm:px-3 sm:text-xs">
              {filtered.length} مريض
            </span>
          </div>
        </div>

        {slice.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={24} />}
            text={
              visitFilter === 'today'
                ? 'لا يوجد مواعيد النهاردة'
                : 'لا يوجد مرضى مطابقون للفلتر'
            }
          />
        ) : (
          <div class="grid grid-cols-2 gap-1.5 sm:gap-3 lg:grid-cols-3">
            {slice.map((p) => (
              <PatientCard key={p.id} patient={p} onOpen={onOpenPatient} />
            ))}
          </div>
        )}

        {hasMore && (
          <div class="mt-4 flex justify-center sm:mt-6">
            <button
              type="button"
              class="btn btn-ghost !min-h-9 text-xs ring-1 ring-slate-200 sm:!min-h-11 sm:text-sm"
              onClick={() => setVisible((v) => v + PAGE)}
            >
              عرض المزيد
            </button>
          </div>
        )}
      </main>

      <button
        type="button"
        class="btn btn-primary fab-mobile fixed z-20 h-12 w-12 !rounded-full !p-0 shadow-lg sm:h-14 sm:w-14"
        style={{
          bottom: 'max(1rem, env(safe-area-inset-bottom))',
          left: 'max(0.85rem, env(safe-area-inset-left))',
        }}
        onClick={openAdd}
        aria-label="إضافة مريض"
      >
        <IconPlus size={22} />
      </button>

      {formOpen && (
        <Suspense fallback={null}>
          <PatientForm open={formOpen} onClose={closeForm} onSave={onSave} />
        </Suspense>
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  )
}
