import { useEffect } from 'preact/hooks'
import { IconFile, IconX } from '../icons'
import type { PatientFile } from '../types'
import { dataUrlToBlobUrl } from '../utils/thumbnail'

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

  // PDF: افتح عبر blob URL عشان الموبايل يفتحها
  const pdfBlobUrl =
    file.isPdf && url && !url.startsWith('blob:') ? (dataUrlToBlobUrl(url) ?? url) : url

  return (
    <div
      class="fixed inset-0 z-50 flex flex-col bg-slate-900/90"
      role="dialog"
      aria-modal="true"
      aria-label={`معاينة ${file.name}`}
      onClick={onClose}
    >
      <div class="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <p class="m-0 truncate font-bold">{file.name}</p>
        <button type="button" class="btn btn-ghost !min-h-11 !w-11 !rounded-full !p-0 text-white" onClick={onClose} aria-label="إغلاق">
          <IconX size={22} />
        </button>
      </div>

      <div class="flex flex-1 items-center justify-center p-4">
        {file.isPdf || !url ? (
          <div
            class="flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-10 text-ink"
            onClick={(e) => e.stopPropagation()}
          >
            <IconFile size={48} />
            <p class="m-0 font-bold">{file.name}</p>
            <p class="m-0 text-sm text-muted">ملف PDF — افتحه أو نزّله</p>
            {pdfBlobUrl ? (
              <div class="mt-1 flex gap-2">
                <a
                  href={pdfBlobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn-primary !min-h-9 !px-4 text-xs"
                >
                  فتح PDF
                </a>
                <a href={pdfBlobUrl} download={file.name} class="btn btn-ghost !min-h-9 !px-4 text-xs">
                  تحميل
                </a>
              </div>
            ) : (
              <p class="m-0 text-xs text-muted">الملف غير متاح للفتح</p>
            )}
          </div>
        ) : (
          <img
            src={url}
            alt={file.name}
            class="max-h-[80dvh] max-w-full rounded-lg object-contain"
            decoding="async"
            onClick={(e) => e.stopPropagation()}
          />
        )}
      </div>
    </div>
  )
}

export default Lightbox
