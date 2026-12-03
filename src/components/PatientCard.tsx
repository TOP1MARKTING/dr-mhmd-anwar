import { memo } from 'preact/compat'
import type { Patient } from '../types'
import { formatAge } from '../utils/age'
import { IconBoy, IconGirl } from '../icons'

interface Props {
  patient: Patient
  onOpen: (id: string) => void
}

function PatientCardInner({ patient, onOpen }: Props) {
  const letter = patient.name.trim().charAt(0) || '?'
  const girl = patient.gender === 'girl'
  const theme = girl ? 'theme-girl' : 'theme-boy'

  return (
    <button
      type="button"
      class={`card group fade-in flex w-full items-center gap-2 p-2.5 text-right transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-primary sm:gap-3 sm:p-3.5 ${theme}`}
      onClick={() => onOpen(patient.id)}
    >
      <div
        class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary sm:h-12 sm:w-12 sm:text-lg"
        aria-hidden="true"
      >
        {letter}
        <span
          class={`absolute -bottom-1 -left-1 flex h-6 w-6 items-center justify-center rounded-full text-white ring-2 ring-white sm:h-7 sm:w-7 ${
            girl ? 'bg-girl' : 'bg-boy'
          }`}
          aria-label={girl ? 'بنت' : 'ولد'}
        >
          {girl ? <IconGirl size={15} /> : <IconBoy size={15} />}
        </span>
      </div>

      <div class="min-w-0 flex-1">
        <div class="break-words text-sm font-bold leading-snug text-ink sm:text-base">
          {patient.name}
        </div>
        <div class="mt-0.5 text-[11px] text-muted sm:text-xs">{formatAge(patient.age)}</div>
      </div>
    </button>
  )
}

export const PatientCard = memo(PatientCardInner)
