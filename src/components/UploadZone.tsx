import { useRef, useState } from 'preact/hooks'
import { IconCamera, IconUpload } from '../icons'
import { isAllowedUpload } from '../utils/fileNormalize'

interface Props {
  onFiles: (files: File[]) => void
  busy?: boolean
}

const ACCEPT_FILES = 'image/*,image/jpeg,image/png,image/webp,image/heic,.pdf,application/pdf'
const ACCEPT_CAMERA = 'image/*'

export function UploadZone({ onFiles, busy }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  const take = (list: FileList | null) => {
    if (!list?.length) return
    const files = Array.from(list).filter(isAllowedUpload)
    if (files.length) onFiles(files)
  }

  return (
    <div
      class={`rounded-xl border border-dashed px-2.5 py-2 transition-colors duration-150 ${
        over ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white'
      } ${busy ? 'opacity-60 pointer-events-none' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        take(e.dataTransfer?.files ?? null)
      }}
    >
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="btn btn-primary flex-1 !min-h-9 !gap-1.5 !rounded-xl !px-2 text-xs"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
        >
          <IconUpload size={15} />
          رفع ملف
        </button>
        <button
          type="button"
          class="btn flex-1 !min-h-9 !gap-1.5 !rounded-xl !bg-accent !px-2 text-xs font-bold text-ink"
          onClick={() => cameraRef.current?.click()}
          disabled={busy}
        >
          <IconCamera size={15} />
          تصوير
        </button>
      </div>
      <p class="m-0 mt-1.5 text-center text-[10px] text-muted">
        {busy ? 'جاري الحفظ...' : 'صور أو PDF صغير — يتحفظ في الحساب مباشرة'}
      </p>

      <input
        ref={fileRef}
        type="file"
        class="sr-only"
        accept={ACCEPT_FILES}
        multiple
        onChange={(e) => {
          take((e.target as HTMLInputElement).files)
          ;(e.target as HTMLInputElement).value = ''
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        class="sr-only"
        accept={ACCEPT_CAMERA}
        capture="environment"
        onChange={(e) => {
          take((e.target as HTMLInputElement).files)
          ;(e.target as HTMLInputElement).value = ''
        }}
      />
    </div>
  )
}
