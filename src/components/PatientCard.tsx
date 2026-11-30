import { memo } from 'preact/compat'
import type { Patient } from '../types'
import { formatAge } from '../utils/age'
import { countByKind } from '../store/patients'
import { formatVisitDate, isToday, visitTypeLabel } from '../utils/visit'
import { IconBoy, IconGirl } from '../icons'

interface Props {
  patient: Patient
  onOpen: (id: string) => void
}

function PatientCardInner({ patient, onOpen }: Props) {
  const letter = patient.name.trim().charAt(0) || '?'
  const counts = countByKind(patient)
  const girl = patient.gender === 'girl'
  const theme = girl ? 'theme-girl' : 'theme-boy'
  const followup = patient.visitType === 'followup'
  const today = isToday(patient.visitDate)

  return (
    <button
      type="button"
      class={`card group fade-in flex w-full flex-col gap-2 p-2.5 text-right transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-primary sm:gap-3 sm:p-4 ${theme}`}
      onClick={() => onOpen(patient.id)}
    >
      <div class="flex items-start gap-2">
        <div
          class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-base font-bold text-primary sm:h-12 sm:w-12 sm:text-lg"
          style={{ width: 40, height: 40 }}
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
          <div class="truncate text-sm font-bold text-ink sm:text-base">{patient.name}</div>
          {patient.diagnosis && (
            <div class="mt-0.5 truncate text-xs font-bold text-primary sm:text-sm">{patient.diagnosis}</div>
          )}
          <div class="mt-0.5 text-xs text-muted sm:text-sm">{formatAge(patient.age)}</div>
          {patient.phone && (
            <div class="phone-ltr mt-0.5 text-[11px] text-muted sm:text-sm" dir="ltr">
              {patient.phone}
            </div>
          )}
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1 sm:gap-2">
        <span
          class={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${
            followup ? 'bg-accent text-ink' : 'bg-primary/10 text-primary'
          }`}
        >
          {visitTypeLabel(patient.visitType)}
        </span>
        <span
          class={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${
            today ? 'bg-primary text-white' : 'bg-slate-100 text-muted'
          }`}
        >
          {today ? 'النهاردة' : formatVisitDate(patient.visitDate)}
        </span>
      </div>

      <div class="flex flex-wrap gap-1 border-t border-slate-100 pt-2 sm:gap-2 sm:pt-3">
        <Badge label="روشتات" count={counts.prescriptions} />
        <Badge label="تحاليل" count={counts.labs} />
        <Badge label="أشعة" count={counts.xrays} />
      </div>
    </button>
  )
}

function Badge({ label, count }: { label: string; count: number }) {
  const active = count > 0
  return (
    <span
      class={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs ${
        active ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-muted'
      }`}
    >
      {label}
      <span
        class={`min-w-4 rounded-full px-1 text-center sm:min-w-5 sm:px-1.5 ${
          active ? 'bg-primary text-white' : 'bg-white text-ink'
        }`}
      >
        {count}
      </span>
    </span>
  )
}

export const PatientCard = memo(PatientCardInner)
