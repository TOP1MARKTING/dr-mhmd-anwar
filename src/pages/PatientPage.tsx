import { useCallback, useEffect, useMemo, useState } from 'preact/hooks'
import type { PatientFile, PatientVisit, TabId } from '../types'
import { usePatient, usePatientsReady } from '../hooks/usePatients'
import { formatAge } from '../utils/age'
import {
  deleteFile,
  deletePatient,
  markFollowupToday,
  updateFileNote,
  updateDiagnosis,
  updateHistory,
  updatePatient,
  uploadPatientFile,
  countByKind,
} from '../store/patients'
import { uploadErrorMessage } from '../utils/imageUpload'
import { revokeFullUrl, setFullUrl } from '../utils/thumbnail'
import { Tabs } from '../components/Tabs'
import { UploadZone } from '../components/UploadZone'
import { FileCard } from '../components/FileCard'
import type { PatientFormValues } from '../components/PatientForm'
import { Toast } from '../components/Toast'
import { formatVisitDate, isToday, visitTypeLabel } from '../utils/visit'
import {
  IconArrowRight,
  IconBoy,
  IconGirl,
  IconHistory,
  IconPencil,
  IconRefresh,
  IconTrash,
  IconX,
} from '../icons'
import { lazy, Suspense } from 'preact/compat'

const Lightbox = lazy(() => import('../components/Lightbox'))
const PatientForm = lazy(() =>
  import('../components/PatientForm').then((m) => ({ default: m.PatientForm })),
)

interface Props {
  id: string
  onBack: () => void
}

const TAB_LABELS: Record<TabId, string> = {
  prescription: 'الروشتات',
  lab: 'التحاليل',
  xray: 'الأشعة',
}

export function PatientPage({ id, onBack }: Props) {
  const patient = usePatient(id)
  const patientsReady = usePatientsReady()
  const [tab, setTab] = useState<TabId>('prescription')
  const [editOpen, setEditOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ file: PatientFile; url: string } | null>(null)
  const [diagnosis, setDiagnosis] = useState('')
  const [savingDiagnosis, setSavingDiagnosis] = useState(false)
  const [history, setHistory] = useState('')
  const [savingHistory, setSavingHistory] = useState(false)

  const counts = useMemo(() => (patient ? countByKind(patient) : { prescriptions: 0, labs: 0, xrays: 0 }), [patient])

  const files = useMemo(() => {
    if (!patient) return []
    return patient.files.filter((f) => f.kind === tab)
  }, [patient, tab])

  // سجل الزيارات — الأحدث أولاً (المخزّن من الأقدم للأحدث)
  const visitsDesc = useMemo(() => (patient ? [...patient.visits].reverse() : []), [patient])

  useEffect(() => {
    if (patient) {
      setDiagnosis(patient.diagnosis)
      setHistory(patient.history ?? '')
    }
  }, [patient?.id, patient?.diagnosis, patient?.history])

  const onSaveDiagnosis = useCallback(async () => {
    if (!patient) return
    const next = diagnosis.trim()
    if (next === patient.diagnosis) return
    setSavingDiagnosis(true)
    try {
      await updateDiagnosis(id, next)
      setToast('تم حفظ التشخيص')
    } catch {
      setToast('تعذر حفظ التشخيص')
    } finally {
      setSavingDiagnosis(false)
    }
  }, [diagnosis, id, patient])

  const onSaveHistory = useCallback(async () => {
    if (!patient) return
    const next = history.trim()
    if (next === (patient.history ?? '')) return
    setSavingHistory(true)
    try {
      await updateHistory(id, next)
      setToast('تم حفظ التاريخ المرضي')
    } catch {
      setToast('تعذر حفظ التاريخ المرضي')
    } finally {
      setSavingHistory(false)
    }
  }, [history, id, patient])

  const onSaveEdit = useCallback(
    async (values: PatientFormValues) => {
      try {
        await updatePatient(id, values)
        setEditOpen(false)
        setToast('تم حفظ التعديلات')
      } catch {
        setToast('تعذر حفظ التعديلات')
      }
    },
    [id],
  )

  const onUpload = useCallback(
    async (list: File[]) => {
      setBusy(true)
      let ok = 0
      let lastError: unknown = null
      try {
        for (const raw of list) {
          try {
            const entry = await uploadPatientFile(id, tab, raw)
            setFullUrl(entry.id, raw)
            ok++
          } catch (err) {
            lastError = err
            console.error('upload failed', err)
          }
        }
        if (ok === list.length) setToast(ok === 1 ? 'تم حفظ الملف' : `تم حفظ ${ok} ملفات`)
        else if (ok > 0) setToast(`تم حفظ ${ok} من ${list.length}`)
        else setToast(uploadErrorMessage(lastError))
      } finally {
        setBusy(false)
      }
    },
    [id, tab],
  )

  const onDelete = useCallback(
    async (fileId: string) => {
      revokeFullUrl(fileId)
      try {
        await deleteFile(id, fileId)
      } catch {
        setToast('تعذر حذف الملف')
      }
    },
    [id],
  )

  const onFollowup = useCallback(async () => {
    try {
      await markFollowupToday(id)
      setToast('تم تسجيل إعادة النهاردة')
    } catch (err) {
      if (err instanceof Error && err.message === 'already-visited-today') {
        setToast('النهاردة متسجل زيارة بالفعل')
      } else {
        setToast('تعذر تسجيل الإعادة')
      }
    }
  }, [id])

  const onDeletePatient = useCallback(async () => {
    setDeleting(true)
    try {
      await deletePatient(id)
      setConfirmDelete(false)
      onBack()
    } catch {
      setDeleting(false)
      setConfirmDelete(false)
      setToast('تعذر حذف المريض')
    }
  }, [id, onBack])

  // المريض مش موجود (اتمسح أو اللينك قديم) → ارجع للقائمة على طول
  useEffect(() => {
    if (patientsReady && !patient) onBack()
  }, [patientsReady, patient, onBack])

  if (!patient) return null

  const letter = patient.name.trim().charAt(0) || '?'
  const girl = patient.gender === 'girl'
  const theme = girl ? 'theme-girl page-theme-girl' : 'theme-boy page-theme-boy'
  // زيارة واحدة في اليوم بس — لو فيه زيارة النهاردة الزرار يبقى مقفول
  const todayVisit = patient.visits.find((v) => isToday(v.date))

  return (
    <div class={`min-h-dvh pb-[env(safe-area-inset-bottom)] ${theme}`}>
      <div class="mx-auto flex max-w-3xl flex-col gap-2 px-2.5 py-2 sm:gap-2.5 sm:px-4 sm:py-4">
        <div class="flex items-center justify-between gap-2 pt-[env(safe-area-inset-top)]">
          <button
            type="button"
            class="btn btn-ghost !min-h-9 !gap-1 !px-3 !text-xs bg-white/70 sm:!min-h-10 sm:!text-sm"
            onClick={onBack}
          >
            <IconArrowRight size={14} class="rotate-180" />
            رجوع
          </button>
          <div class="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              class="btn btn-ghost !min-h-9 !w-9 shrink-0 !rounded-full !p-0 bg-white/70 sm:!min-h-10 sm:!w-10"
              aria-label="تعديل البيانات"
              onClick={() => setEditOpen(true)}
            >
              <IconPencil size={14} />
            </button>
            <button
              type="button"
              class="btn btn-ghost !min-h-9 !w-9 shrink-0 !rounded-full !p-0 bg-white/70 text-danger sm:!min-h-10 sm:!w-10"
              aria-label="حذف المريض"
              onClick={() => setConfirmDelete(true)}
            >
              <IconTrash size={14} />
            </button>
          </div>
        </div>

        <section class="card !rounded-xl p-2.5 sm:!rounded-2xl sm:p-3">
          <div class="flex items-start gap-2.5 sm:gap-3">
            <div
              class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary sm:h-12 sm:w-12 sm:text-xl"
              aria-hidden="true"
            >
              {letter}
              <span
                class={`absolute -bottom-0.5 -left-0.5 flex h-4 w-4 items-center justify-center rounded-full text-white sm:h-5 sm:w-5 ${
                  girl ? 'bg-girl' : 'bg-boy'
                }`}
              >
                {girl ? <IconGirl size={10} /> : <IconBoy size={10} />}
              </span>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 class="m-0 text-base font-bold leading-tight text-ink sm:text-lg">{patient.name}</h2>
                <span
                  class={`inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-bold sm:px-2 sm:text-[11px] ${
                    girl ? 'bg-girl-soft text-girl' : 'bg-boy-soft text-boy'
                  }`}
                >
                  {girl ? 'بنت' : 'ولد'}
                </span>
              </div>

              <div class="mt-1.5 flex flex-wrap items-center gap-1 sm:mt-2 sm:gap-1.5">
                <span
                  class={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold sm:px-2.5 sm:text-[11px] ${
                    patient.visitType === 'followup'
                      ? 'bg-accent text-ink'
                      : 'bg-primary/10 text-primary'
                  }`}
                >
                  {visitTypeLabel(patient.visitType)}
                </span>
                <span
                  class={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold sm:px-2.5 sm:text-[11px] ${
                    isToday(patient.visitDate) ? 'bg-primary text-white' : 'bg-slate-100 text-muted'
                  }`}
                >
                  {isToday(patient.visitDate) ? 'النهاردة' : formatVisitDate(patient.visitDate)}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-2 border-t border-slate-100 pt-2 sm:mt-3 sm:pt-2.5">
            <label class="block">
              <span class="text-[9px] font-bold text-muted sm:text-[10px]">التشخيص</span>
              <input
                class="input input-compact mt-0.5"
                value={diagnosis}
                placeholder="اكتب التشخيص هنا..."
                disabled={savingDiagnosis}
                onInput={(e) => setDiagnosis((e.target as HTMLInputElement).value)}
                onBlur={() => void onSaveDiagnosis()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                }}
              />
            </label>
            <label class="mt-2 block">
              <span class="text-[9px] font-bold text-muted sm:text-[10px]">التاريخ المرضي</span>
              <textarea
                class="input input-compact mt-0.5 min-h-16 resize-y"
                value={history}
                placeholder="أمراض سابقة، أدوية، تاريخ عصبي..."
                disabled={savingHistory}
                onInput={(e) => setHistory((e.target as HTMLTextAreaElement).value)}
                onBlur={() => void onSaveHistory()}
              />
            </label>
          </div>

          <div class="mt-2 grid grid-cols-2 gap-1.5 text-[11px] sm:mt-2.5 sm:gap-2 sm:text-xs">
            <div class="rounded-lg bg-slate-50 px-2 py-1.5 sm:rounded-xl sm:px-2.5">
              <div class="text-[9px] font-bold text-muted sm:text-[10px]">السن</div>
              <div class="mt-0.5 font-bold text-ink">{formatAge(patient.age)}</div>
            </div>
            <div class="rounded-lg bg-slate-50 px-2 py-1.5 sm:rounded-xl sm:px-2.5">
              <div class="text-[9px] font-bold text-muted sm:text-[10px]">التليفون</div>
              <div class="phone-ltr mt-0.5 truncate font-bold text-ink" dir="ltr">
                {patient.phone || '—'}
              </div>
            </div>
            {patient.address && (
              <div class="col-span-2 rounded-lg bg-slate-50 px-2 py-1.5 sm:rounded-xl sm:px-2.5">
                <div class="text-[9px] font-bold text-muted sm:text-[10px]">العنوان</div>
                <div class="mt-0.5 font-bold text-ink">{patient.address}</div>
              </div>
            )}
          </div>

          <div class="mt-2.5 flex items-stretch gap-1.5">
            {todayVisit ? (
              <div class="flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent/50 px-3 py-2 text-xs font-bold text-ink sm:min-h-11">
                <IconRefresh size={14} />
                {todayVisit.type === 'followup' ? 'مسجّل كإعادة النهاردة' : 'متسجل كشف النهاردة'}
              </div>
            ) : (
              <button
                type="button"
                class="btn min-w-0 flex-1 !min-h-10 !gap-2 !rounded-xl !border-2 !border-dashed !border-primary/40 !bg-primary/5 !px-3 text-sm font-bold text-primary hover:!bg-primary/10 sm:!min-h-11"
                onClick={() => void onFollowup()}
              >
                <IconRefresh size={16} />
                جه إعادة النهاردة
              </button>
            )}
            <button
              type="button"
              class="btn shrink-0 !min-h-10 !gap-1.5 !rounded-xl !border !border-slate-200 !bg-white !px-3 text-xs font-bold text-ink hover:!bg-slate-50 sm:!min-h-11"
              aria-label="سجل الزيارات"
              aria-haspopup="dialog"
              onClick={() => setHistoryOpen(true)}
            >
              <IconHistory size={16} class="text-primary" />
              <span class="rounded-full bg-primary/10 px-1.5 text-[11px] text-primary">
                {visitsDesc.length}
              </span>
            </button>
          </div>
        </section>

        <div class="mx-auto w-full max-w-lg">
          <Tabs
            active={tab}
            onChange={setTab}
            tabs={[
              { id: 'prescription', label: TAB_LABELS.prescription, count: counts.prescriptions },
              { id: 'lab', label: TAB_LABELS.lab, count: counts.labs },
              { id: 'xray', label: TAB_LABELS.xray, count: counts.xrays },
            ]}
          />
        </div>

        <div
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          class="mx-auto flex w-full max-w-lg flex-col gap-1.5 sm:gap-2"
        >
          <UploadZone
            onFiles={onUpload}
            onRejected={() => setToast('مسموح برفع الصور فقط — مش ملفات')}
            busy={busy}
          />

          {files.length === 0 ? (
            <p class="m-0 py-1.5 text-center text-[11px] text-muted sm:py-2 sm:text-xs">
              لا توجد ملفات بعد
            </p>
          ) : (
            files.map((f) => (
              <FileCard
                key={f.id}
                patientId={id}
                file={f}
                onError={setToast}
                onPreview={(file, url) => setPreview({ file, url })}
                onNote={(fid, note) => {
                  void updateFileNote(id, fid, note).catch(() =>
                    setToast('تعذر حفظ الملاحظة'),
                  )
                }}
                onDelete={onDelete}
              />
            ))
          )}
        </div>
      </div>

      {confirmDelete && (
        <div
          class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-3"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setConfirmDelete(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="حذف المريض"
            class="fade-in w-full max-w-xs rounded-2xl bg-white p-4 shadow-xl"
          >
            <p class="m-0 text-center text-sm font-bold text-ink">
              حذف المريض «{patient.name}»؟
            </p>
            <p class="m-0 mt-1 text-center text-xs text-muted">
              هيتمسح مع كل الصور والملفات، ومش هينفع يترجع.
            </p>
            <div class="mt-3 flex gap-2">
              <button
                type="button"
                class="btn btn-danger flex-1 !min-h-10 text-sm"
                disabled={deleting}
                onClick={() => void onDeletePatient()}
              >
                {deleting ? 'جاري الحذف...' : 'حذف'}
              </button>
              <button
                type="button"
                class="btn btn-ghost flex-1 !min-h-10 text-sm"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {editOpen && (
        <Suspense fallback={null}>
          <PatientForm open={editOpen} initial={patient} onClose={() => setEditOpen(false)} onSave={onSaveEdit} />
        </Suspense>
      )}
      {historyOpen && (
        <VisitHistory visits={visitsDesc} onClose={() => setHistoryOpen(false)} />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {preview && (
        <Suspense fallback={null}>
          <Lightbox file={preview.file} url={preview.url} onClose={() => setPreview(null)} />
        </Suspense>
      )}
    </div>
  )
}

function VisitHistory({ visits, onClose }: { visits: PatientVisit[]; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-3"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="سجل الزيارات"
        class="fade-in flex max-h-[80dvh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div class="flex shrink-0 items-center justify-between border-b border-slate-100 px-3 py-2.5">
          <h2 class="m-0 flex items-center gap-1.5 text-sm font-bold text-ink">
            <IconHistory size={16} class="text-primary" />
            سجل الزيارات
            <span class="text-[11px] font-bold text-muted">
              ({visits.length} {visits.length === 1 ? 'زيارة' : 'زيارات'})
            </span>
          </h2>
          <button
            type="button"
            class="btn btn-ghost !min-h-9 !w-9 !rounded-full !p-0"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <IconX size={16} />
          </button>
        </div>
        <ul class="m-0 flex list-none flex-col gap-1 overflow-y-auto p-2.5">
          {visits.map((v, i) => (
            <li
              key={`${v.date}-${v.type}-${i}`}
              class="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-2"
            >
              <span class="text-xs font-bold text-ink">
                {isToday(v.date) ? 'النهاردة' : formatVisitDate(v.date)}
              </span>
              <span
                class={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  v.type === 'followup' ? 'bg-accent text-ink' : 'bg-primary/10 text-primary'
                }`}
              >
                {visitTypeLabel(v.type)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default PatientPage
