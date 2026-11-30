import type { ComponentChildren } from 'preact'

interface Props {
  icon: ComponentChildren
  text: string
}

export function EmptyState({ icon, text }: Props) {
  return (
    <div class="fade-in flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div class="flex h-14 w-14 items-center justify-center rounded-full bg-accent/60 text-ink">
        {icon}
      </div>
      <p class="text-muted m-0 text-sm">{text}</p>
    </div>
  )
}
