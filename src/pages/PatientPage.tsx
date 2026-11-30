import { useCallback, useMemo, useState } from 'preact/hooks'
import type { PatientFile, TabId } from '../types'
import { usePatient } from '../hooks/usePatients'
import { formatAge } from '../utils/age'
import {
  deleteFile,
  markFollowupToday,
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
import { formatVisitDate, isToday, todayISO, visitTypeLabel } from '../utils/visit'
import { IconArrowRight, IconBoy, IconGirl, IconPencil, IconRefresh } from '../icons'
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
      let ok = 0
      let fail = 0
      try {
        const { normalizeUploadFile } = await import('../utils/fileNormalize')
        for (const raw of list) {
          try {
            const file = normalizeUploadFile(raw)
            const { thumbUrl, isPdf } = await createThumbnail(file)
            const entry = await uploadPatientFile(id, tab, file, thumbUrl, isPdf)
            setFullUrl(entry.id, file)
            ok++
          } catch {
            fail++
          }
        }
        if (ok && !fail) setToast(ok === 1 ? 'تم رفع الملف' : `تم رفع ${ok} ملفات`)
        else if (ok && fail) setToast(`تم رفع ${ok} وتعذر ${fail}`)
        else setToast('تعذر رفع الملف — تحقق من Storage والقواعد')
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
    } catch {
      setToast('تعذر تسجيل الإعادة')
    }
  }, [id])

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
    <div class={`min-h-dvh pb-[env(safe-area-inset-bottom)] ${theme}`}>
      <div class="mx-auto flex max-w-3xl flex-col gap-2 px-2.5 py-2 sm:gap-2.5 sm:px-4 sm:py-4">
        <div class="flex items-center justify-between gap-2 pt-[env(safe-area-inset-top)]">
          <button
            type="button"
            class="btn btn-ghost !min-h-8 !gap-1 !px-2 !text-xs bg-white/70 sm:!min-h-9 sm:!text-sm"
            onClick={onBack}
          >
            <IconArrowRight size={14} class="rotate-180" />
            رجوع
          </button>
          <button
            type="button"
            class="btn btn-ghost !min-h-8 !w-8 shrink-0 !rounded-full !p-0 bg-white/70 sm:!min-h-9 sm:!w-9"
            aria-label="تعديل البيانات"
            onClick={() => setEditOpen(true)}
          >
            <IconPencil size={14} />
          </button>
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

              {patient.diagnosis ? (
                <p class="m-0 mt-0.5 text-xs font-bold text-primary sm:mt-1 sm:text-sm">
                  {patient.diagnosis}
                </p>
              ) : (
                <p class="m-0 mt-0.5 text-[10px] text-muted sm:mt-1 sm:text-xs">بدون تشخيص</p>
              )}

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

          <div class="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2 text-[11px] sm:mt-3 sm:gap-2 sm:pt-2.5 sm:text-xs">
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

          {!(patient.visitType === 'followup' && patient.visitDate === todayISO()) ? (
            <button
              type="button"
              class="btn mt-2.5 w-full !min-h-10 !gap-2 !rounded-xl !border-2 !border-dashed !border-primary/40 !bg-primary/5 !px-3 text-sm font-bold text-primary hover:!bg-primary/10 sm:!min-h-11"
              onClick={() => void onFollowup()}
            >
              <IconRefresh size={16} />
              جه إعادة النهاردة
            </button>
          ) : (
            <div class="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-accent/50 px-3 py-2 text-xs font-bold text-ink">
              <IconRefresh size={14} />
              مسجّل كإعادة النهاردة
            </div>
          )}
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
          <UploadZone onFiles={onUpload} busy={busy} />

          {files.length === 0 ? (
            <p class="m-0 py-1.5 text-center text-[11px] text-muted sm:py-2 sm:text-xs">
              لا توجد ملفات بعد
            </p>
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
