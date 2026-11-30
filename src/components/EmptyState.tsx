import type { ComponentChildren } from 'preact'

interface Props {
  icon: ComponentChildren
  text: string
}

export function EmptyState({ icon, text }: Props) {
  return (
    <div class="fade-in flex flex-col items-center justify-center gap-2 px-4 py-8 text-center sm:gap-3 sm:px-6 sm:py-16">
      <div class="flex h-11 w-11 items-center justify-center rounded-full bg-accent/60 text-ink sm:h-14 sm:w-14">
        {icon}
      </div>
      <p class="text-muted m-0 text-xs sm:text-sm">{text}</p>
    </div>
  )
}
