import { useCallback, useMemo, useState } from 'preact/hooks'
import { TopBar } from '../components/TopBar'
import { PatientCard } from '../components/PatientCard'
import { EmptyState } from '../components/EmptyState'
import { PatientForm, type PatientFormValues } from '../components/PatientForm'
import { Toast } from '../components/Toast'
import { IconPlus, IconUsers } from '../icons'
import { useDebounced, usePatients } from '../hooks/usePatients'
import { addPatient, filterPatients, type VisitFilter } from '../store/patients'

const PAGE = 20

const FILTERS: { id: VisitFilter; label: string }[] = [
  { id: 'today', label: 'النهاردة' },
  { id: 'all', label: 'الكل' },
]

interface Props {
  onOpenPatient: (id: string) => void
  onLogout?: () => void
}

export function PatientsList({ onOpenPatient, onLogout }: Props) {
  const patients = usePatients()
  const [query, setQuery] = useState('')
  const debounced = useDebounced(query, 150)
  const [visitFilter, setVisitFilter] = useState<VisitFilter>('today')
  const [visible, setVisible] = useState(PAGE)
  const [formOpen, setFormOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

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

  const title =
    visitFilter === 'today'
      ? 'مواعيد النهاردة'
      : debounced
        ? 'نتائج البحث'
        : 'كل المرضى'

  return (
    <div class="pb-24 sm:pb-8">
      <TopBar search={query} onSearch={onSearch} onAdd={openAdd} onLogout={onLogout} />

      <main class="mx-auto max-w-6xl px-4 py-4">
        <div
          class="mb-4 flex justify-center gap-2 overflow-x-auto pb-1"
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
                class={`btn !min-h-10 shrink-0 !rounded-full !px-4 text-sm ${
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

        <div class="mb-4 flex items-center justify-between gap-3">
          <p class="m-0 text-sm text-muted">{title}</p>
          <span class="inline-flex min-h-8 items-center rounded-full bg-accent/60 px-3 text-xs font-bold text-ink">
            {filtered.length} مريض
          </span>
        </div>

        {slice.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={28} />}
            text={
              visitFilter === 'today'
                ? 'لا يوجد مواعيد النهاردة'
                : 'لا يوجد مرضى مطابقون للفلتر'
            }
          />
        ) : (
          <div class="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
            {slice.map((p) => (
              <PatientCard key={p.id} patient={p} onOpen={onOpenPatient} />
            ))}
          </div>
        )}

        {hasMore && (
          <div class="mt-6 flex justify-center">
            <button
              type="button"
              class="btn btn-ghost ring-1 ring-slate-200"
              onClick={() => setVisible((v) => v + PAGE)}
            >
              عرض المزيد
            </button>
          </div>
        )}
      </main>

      <button
        type="button"
        class="btn btn-primary fab-mobile fixed z-20 h-14 w-14 !rounded-full !p-0 shadow-lg"
        style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom))', left: '1.25rem' }}
        onClick={openAdd}
        aria-label="إضافة مريض"
      >
        <IconPlus size={26} />
      </button>

      <PatientForm open={formOpen} onClose={closeForm} onSave={onSave} />
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  )
}
