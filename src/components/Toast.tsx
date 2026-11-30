import { useEffect } from 'preact/hooks'
import { IconCheck } from '../icons'

interface Props {
  message: string
  onClose: () => void
  duration?: number
}

export function Toast({ message, onClose, duration = 2500 }: Props) {
  useEffect(() => {
    const t = window.setTimeout(onClose, duration)
    return () => window.clearTimeout(t)
  }, [onClose, duration])

  return (
    <div
      role="status"
      aria-live="polite"
      class="toast-enter fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-lg md:bottom-8"
    >
      <span class="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white">
        <IconCheck size={14} />
      </span>
      {message}
    </div>
  )
}
