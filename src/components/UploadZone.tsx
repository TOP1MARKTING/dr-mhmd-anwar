import { useRef, useState } from 'preact/hooks'
import { IconUpload } from '../icons'

interface Props {
  onFiles: (files: File[]) => void
  busy?: boolean
}

const ACCEPT = 'image/*,.pdf,application/pdf'

export function UploadZone({ onFiles, busy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  const take = (list: FileList | null) => {
    if (!list?.length) return
    const files = Array.from(list).filter(
      (f) => f.type.startsWith('image/') || f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    )
    if (files.length) onFiles(files)
  }

  return (
    <div
      class={`flex cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-dashed px-3 py-2.5 text-center transition-colors duration-150 ${
        over ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white'
      } ${busy ? 'opacity-60 pointer-events-none' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="رفع ملف"
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          inputRef.current?.click()
        }
      }}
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
      <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <IconUpload size={16} />
      </div>
      <div class="min-w-0 text-start">
        <p class="m-0 text-xs font-bold text-ink">اسحب الملف أو اضغط للرفع</p>
        <p class="m-0 text-[11px] text-muted">صور أو PDF</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        class="sr-only"
        accept={ACCEPT}
        multiple
        onChange={(e) => {
          take((e.target as HTMLInputElement).files)
          ;(e.target as HTMLInputElement).value = ''
        }}
      />
    </div>
  )
}
