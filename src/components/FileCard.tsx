import { useEffect, useRef, useState } from 'preact/hooks'
import type { PatientFile } from '../types'
import { IconFile, IconTrash } from '../icons'
import { getFullUrl } from '../utils/thumbnail'

interface Props {
  file: PatientFile
  onPreview: (file: PatientFile, url: string) => void
  onNote: (id: string, note: string) => void
  onDelete: (id: string) => void
}

export function FileCard({ file, onPreview, onNote, onDelete }: Props) {
  const [confirm, setConfirm] = useState(false)
  const [note, setNote] = useState(file.note)
  const popRef = useRef<HTMLDivElement>(null)

  useEffect(() => setNote(file.note), [file.note])

  useEffect(() => {
    if (!confirm) return
    const onDoc = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setConfirm(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirm(false)
    }
    document.addEventListener('mousedown', onDoc)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('keydown', onKey)
    }
  }, [confirm])

  const date = formatDate(file.uploadedAt)
  const previewSrc = file.thumbUrl || file.url || getFullUrl(file.id) || ''

  const openPreview = () => {
    const full = getFullUrl(file.id) || file.url || file.thumbUrl
    if (file.isPdf && file.url) {
      // data URL أو رابط — افتح في تاب جديدة
      window.open(file.url, '_blank', 'noopener,noreferrer')
      return
    }
    if (full) onPreview(file, full)
    else if (file.isPdf) onPreview(file, '')
  }

  return (
    <article class="card fade-in flex gap-2 p-2 sm:gap-3 sm:p-3">
      <button
        type="button"
        class="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100 focus-visible:ring-2 focus-visible:ring-primary sm:h-16 sm:w-16 sm:rounded-xl"
        onClick={openPreview}
        aria-label={`معاينة ${file.name}`}
      >
        {file.isPdf || !previewSrc ? (
          <span class="flex h-full w-full items-center justify-center text-primary">
            <IconFile size={22} />
          </span>
        ) : (
          <img
            src={previewSrc}
            alt=""
            width={48}
            height={48}
            class="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        )}
      </button>

      <div class="min-w-0 flex-1">
        <div class="truncate text-xs font-bold text-ink sm:text-sm">{file.name}</div>
        <div class="text-[10px] text-muted sm:text-xs">{date}</div>
        <label class="sr-only" for={`note-${file.id}`}>
          ملاحظة
        </label>
        <input
          id={`note-${file.id}`}
          class="input mt-1.5 !min-h-8 !py-1 text-xs sm:mt-2 sm:!min-h-9 sm:!py-1.5 sm:text-sm"
          placeholder="ملاحظة (اختياري)"
          value={note}
          onInput={(e) => setNote((e.target as HTMLInputElement).value)}
          onBlur={() => {
            if (note !== file.note) onNote(file.id, note)
          }}
        />
      </div>

      <div class="relative shrink-0">
        <button
          type="button"
          class="btn btn-ghost !min-h-9 !w-9 !rounded-full !p-0 text-danger sm:!min-h-11 sm:!w-11"
          aria-label="حذف الملف"
          onClick={() => setConfirm(true)}
        >
          <IconTrash size={16} />
        </button>

        {confirm && (
          <div
            ref={popRef}
            role="dialog"
            aria-label="تأكيد الحذف"
            class="absolute left-0 top-full z-10 mt-1 w-44 rounded-xl bg-white p-3 shadow-lg ring-1 ring-slate-100"
          >
            <p class="m-0 mb-2 text-sm text-ink">حذف هذا الملف؟</p>
            <div class="flex gap-2">
              <button
                type="button"
                class="btn btn-danger !min-h-9 flex-1 !text-xs"
                onClick={() => {
                  setConfirm(false)
                  onDelete(file.id)
                }}
              >
                حذف
              </button>
              <button type="button" class="btn btn-ghost !min-h-9 flex-1 !text-xs" onClick={() => setConfirm(false)}>
                إلغاء
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso)
    // Arabic month names, Western digits
    return d.toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return iso
  }
}
