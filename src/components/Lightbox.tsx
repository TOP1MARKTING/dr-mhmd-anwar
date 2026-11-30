import { useEffect } from 'preact/hooks'
import { IconFile, IconX } from '../icons'
import type { PatientFile } from '../types'

interface Props {
  file: PatientFile
  url: string
  onClose: () => void
}

export function Lightbox({ file, url, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div
      class="fixed inset-0 z-50 flex flex-col bg-slate-900/90"
      role="dialog"
      aria-modal="true"
      aria-label={`معاينة ${file.name}`}
      onClick={onClose}
    >
      <div class="flex items-center justify-between gap-3 px-4 py-3 text-white" onClick={(e) => e.stopPropagation()}>
        <p class="m-0 truncate font-bold">{file.name}</p>
        <button type="button" class="btn btn-ghost !min-h-11 !w-11 !rounded-full !p-0 text-white" onClick={onClose} aria-label="إغلاق">
          <IconX size={22} />
        </button>
      </div>

      <div class="flex flex-1 items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
        {file.isPdf || !url ? (
          <div class="flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-10 text-ink">
            <IconFile size={48} />
            <p class="m-0 font-bold">{file.name}</p>
            <p class="m-0 text-sm text-muted">معاينة PDF غير متاحة في النسخة التجريبية</p>
          </div>
        ) : (
          <img
            src={url}
            alt={file.name}
            class="max-h-[80dvh] max-w-full rounded-lg object-contain"
            decoding="async"
          />
        )}
      </div>
    </div>
  )
}

export default Lightbox
