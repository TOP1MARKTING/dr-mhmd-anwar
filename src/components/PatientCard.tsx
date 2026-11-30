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
  const filesTotal = counts.prescriptions + counts.labs + counts.xrays

  return (
    <button
      type="button"
      class={`card group fade-in flex w-full flex-col gap-1.5 p-2 text-right transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-primary sm:gap-2.5 sm:p-3.5 ${theme}`}
      onClick={() => onOpen(patient.id)}
    >
      <div class="flex items-start gap-1.5 sm:gap-2.5">
        <div
          class="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary sm:h-11 sm:w-11 sm:text-base"
          aria-hidden="true"
        >
          {letter}
          <span
            class={`absolute -bottom-0.5 -left-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-white sm:h-5 sm:w-5 ${
              girl ? 'bg-girl' : 'bg-boy'
            }`}
          >
            {girl ? <IconGirl size={8} /> : <IconBoy size={8} />}
          </span>
        </div>

        <div class="min-w-0 flex-1">
          <div class="truncate text-xs font-bold text-ink sm:text-base">{patient.name}</div>
          {patient.diagnosis ? (
            <div class="mt-0.5 truncate text-[10px] font-bold text-primary sm:text-sm">
              {patient.diagnosis}
            </div>
          ) : null}
          <div class="mt-0.5 truncate text-[10px] text-muted sm:text-xs">{formatAge(patient.age)}</div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1">
        <span
          class={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-bold sm:px-2 sm:text-[10px] ${
            followup ? 'bg-accent text-ink' : 'bg-primary/10 text-primary'
          }`}
        >
          {visitTypeLabel(patient.visitType)}
        </span>
        <span
          class={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-bold sm:px-2 sm:text-[10px] ${
            today ? 'bg-primary text-white' : 'bg-slate-100 text-muted'
          }`}
        >
          {today ? 'النهاردة' : formatVisitDate(patient.visitDate)}
        </span>
      </div>

      {patient.phone ? (
        <div class="phone-ltr truncate text-[10px] text-muted sm:text-xs" dir="ltr">
          {patient.phone}
        </div>
      ) : null}

      <div class="flex flex-wrap gap-1 border-t border-slate-100 pt-1.5 sm:gap-1.5 sm:pt-2">
        <Badge label="روشتات" count={counts.prescriptions} />
        <Badge label="تحاليل" count={counts.labs} />
        <Badge label="أشعة" count={counts.xrays} />
        <span class="sr-only">{filesTotal} ملف</span>
      </div>
    </button>
  )
}

function Badge({ label, count }: { label: string; count: number }) {
  const active = count > 0
  return (
    <span
      class={`inline-flex items-center gap-0.5 rounded-full px-1 py-0.5 text-[9px] font-bold sm:gap-1 sm:px-1.5 sm:text-[10px] ${
        active ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-muted'
      }`}
    >
      {label}
      <span
        class={`min-w-3.5 rounded-full px-0.5 text-center sm:min-w-4 sm:px-1 ${
          active ? 'bg-primary text-white' : 'bg-white text-ink'
        }`}
      >
        {count}
      </span>
    </span>
  )
}

export const PatientCard = memo(PatientCardInner)
