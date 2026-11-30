import { useCallback, useMemo, useState } from 'preact/hooks'
import type { PatientFile, TabId } from '../types'
import { usePatient } from '../hooks/usePatients'
import { formatAge } from '../utils/age'
import {
  deleteFile,
  updateFileNote,
  updatePatient,
  uploadPatientFile,
  countByKind,
} from '../store/patients'
import { createThumbnail, revokeFullUrl, setFullUrl } from '../utils/thumbnail'
import { Tabs } from '../components/Tabs'
import { UploadZone } from '../components/UploadZone'
import { FileCard } from '../components/FileCard'
import { PatientForm, type PatientFormValues } from '../components/PatientForm'
import { Toast } from '../components/Toast'
import { formatVisitDate, isToday, visitTypeLabel } from '../utils/visit'
import { IconArrowRight, IconBoy, IconGirl, IconPencil } from '../icons'
import { lazy, Suspense } from 'preact/compat'

const Lightbox = lazy(() => import('../components/Lightbox'))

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
  const [tab, setTab] = useState<TabId>('prescription')
  const [editOpen, setEditOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ file: PatientFile; url: string } | null>(null)

  const counts = useMemo(() => (patient ? countByKind(patient) : { prescriptions: 0, labs: 0, xrays: 0 }), [patient])

  const files = useMemo(() => {
    if (!patient) return []
    return patient.files.filter((f) => f.kind === tab)
  }, [patient, tab])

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
      try {
        for (const file of list) {
          const { thumbUrl, isPdf } = await createThumbnail(file)
          const entry = await uploadPatientFile(id, tab, file, thumbUrl, isPdf)
          setFullUrl(entry.id, file)
        }
        setToast('تم رفع الملف')
      } catch {
        setToast('تعذر رفع الملف — تحقق من Storage')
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

  if (!patient) {
    return (
      <div class="mx-auto max-w-lg px-4 py-16 text-center">
        <p class="text-muted">المريض غير موجود</p>
        <button type="button" class="btn btn-primary mt-4" onClick={onBack}>
          العودة للقائمة
        </button>
      </div>
    )
  }

  const letter = patient.name.trim().charAt(0) || '?'
  const girl = patient.gender === 'girl'
  const theme = girl ? 'theme-girl page-theme-girl' : 'theme-boy page-theme-boy'

  return (
    <div class={`min-h-dvh ${theme}`}>
      <div class="mx-auto flex max-w-3xl flex-col gap-2.5 px-3 py-3 sm:px-4 sm:py-4">
        <div class="flex items-center justify-between gap-2">
          <button
            type="button"
            class="btn btn-ghost !min-h-9 !gap-1 !px-2 !text-sm bg-white/70"
            onClick={onBack}
          >
            <IconArrowRight size={16} class="rotate-180" />
            رجوع
          </button>
          <button
            type="button"
            class="btn btn-ghost !min-h-9 !w-9 shrink-0 !rounded-full !p-0 bg-white/70"
            aria-label="تعديل البيانات"
            onClick={() => setEditOpen(true)}
          >
            <IconPencil size={16} />
          </button>
        </div>

        <section class="card !rounded-2xl p-3">
          <div class="flex items-start gap-3">
            <div
              class="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xl font-bold text-primary"
              aria-hidden="true"
            >
              {letter}
              <span
                class={`absolute -bottom-0.5 -left-0.5 flex h-5 w-5 items-center justify-center rounded-full text-white ${
                  girl ? 'bg-girl' : 'bg-boy'
                }`}
              >
                {girl ? <IconGirl size={11} /> : <IconBoy size={11} />}
              </span>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="m-0 text-lg font-bold leading-tight text-ink">{patient.name}</h2>
                <span
                  class={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    girl ? 'bg-girl-soft text-girl' : 'bg-boy-soft text-boy'
                  }`}
                >
                  {girl ? 'بنت' : 'ولد'}
                </span>
              </div>

              {patient.diagnosis ? (
                <p class="m-0 mt-1 text-sm font-bold text-primary">{patient.diagnosis}</p>
              ) : (
                <p class="m-0 mt-1 text-xs text-muted">بدون تشخيص</p>
              )}

              <div class="mt-2 flex flex-wrap items-center gap-1.5">
                <span
                  class={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    patient.visitType === 'followup'
                      ? 'bg-accent text-ink'
                      : 'bg-primary/10 text-primary'
                  }`}
                >
                  {visitTypeLabel(patient.visitType)}
                </span>
                <span
                  class={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isToday(patient.visitDate) ? 'bg-primary text-white' : 'bg-slate-100 text-muted'
                  }`}
                >
                  {isToday(patient.visitDate) ? 'النهاردة' : formatVisitDate(patient.visitDate)}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5 text-xs">
            <div class="rounded-xl bg-slate-50 px-2.5 py-1.5">
              <div class="text-[10px] font-bold text-muted">السن</div>
              <div class="mt-0.5 font-bold text-ink">{formatAge(patient.age)}</div>
            </div>
            <div class="rounded-xl bg-slate-50 px-2.5 py-1.5">
              <div class="text-[10px] font-bold text-muted">التليفون</div>
              <div class="phone-ltr mt-0.5 font-bold text-ink" dir="ltr">
                {patient.phone || '—'}
              </div>
            </div>
            {patient.address && (
              <div class="col-span-2 rounded-xl bg-slate-50 px-2.5 py-1.5">
                <div class="text-[10px] font-bold text-muted">العنوان</div>
                <div class="mt-0.5 font-bold text-ink">{patient.address}</div>
              </div>
            )}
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
          class="mx-auto flex w-full max-w-lg flex-col gap-2"
        >
          <UploadZone onFiles={onUpload} busy={busy} />

          {files.length === 0 ? (
            <p class="m-0 py-2 text-center text-xs text-muted">لا توجد ملفات بعد</p>
          ) : (
            files.map((f) => (
              <FileCard
                key={f.id}
                file={f}
                onPreview={(file, url) => setPreview({ file, url })}
                onNote={(fid, note) => {
                  void updateFileNote(id, fid, note)
                }}
                onDelete={onDelete}
              />
            ))
          )}
        </div>
      </div>

      <PatientForm open={editOpen} initial={patient} onClose={() => setEditOpen(false)} onSave={onSaveEdit} />
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {preview && (
        <Suspense fallback={null}>
          <Lightbox file={preview.file} url={preview.url} onClose={() => setPreview(null)} />
        </Suspense>
      )}
    </div>
  )
}

export default PatientPage
