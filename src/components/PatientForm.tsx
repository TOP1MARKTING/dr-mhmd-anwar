import { useEffect, useId, useRef, useState } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import type { AgeInput, Gender, Patient, VisitType } from '../types'
import { isValidEgyptianPhone, normalizePhone } from '../utils/phone'
import { todayISO } from '../utils/visit'
import { IconBoy, IconGirl, IconX } from '../icons'

export interface PatientFormValues {
  name: string
  gender: Gender
  diagnosis: string
  visitType: VisitType
  visitDate: string
  phone: string
  address: string
  age: AgeInput
}

interface Props {
  open: boolean
  initial?: Patient | null
  onClose: () => void
  onSave: (values: PatientFormValues) => void
}

interface Errors {
  name?: string
  gender?: string
  phone?: string
  age?: string
}

const emptyAge = (): AgeInput => ({ newborn: false, years: 0, months: 0, days: 0 })

export function PatientForm({ open, initial, onClose, onSave }: Props) {
  const titleId = useId()
  const firstRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [gender, setGender] = useState<Gender>('boy')
  const [diagnosis, setDiagnosis] = useState('')
  const [visitType, setVisitType] = useState<VisitType>('exam')
  const [visitDate, setVisitDate] = useState(todayISO())
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [age, setAge] = useState<AgeInput>(emptyAge())
  const [errors, setErrors] = useState<Errors>({})

  useEffect(() => {
    if (!open) return
    if (initial) {
      setName(initial.name)
      setGender(initial.gender === 'girl' ? 'girl' : 'boy')
      setDiagnosis(initial.diagnosis ?? '')
      setVisitType(initial.visitType === 'followup' ? 'followup' : 'exam')
      setVisitDate(initial.visitDate || todayISO())
      setPhone(initial.phone)
      setAddress(initial.address)
      setAge({ ...initial.age })
    } else {
      setName('')
      setGender('boy')
      setDiagnosis('')
      setVisitType('exam')
      setVisitDate(todayISO())
      setPhone('')
      setAddress('')
      setAge(emptyAge())
    }
    setErrors({})
    const t = window.setTimeout(() => firstRef.current?.focus(), 50)
    return () => window.clearTimeout(t)
  }, [open, initial])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const validate = (): boolean => {
    const next: Errors = {}
    if (!name.trim()) next.name = 'اسم الطفل مطلوب'
    const ph = normalizePhone(phone)
    if (!ph) next.phone = 'رقم التليفون مطلوب'
    else if (!isValidEgyptianPhone(ph)) next.phone = 'أدخل رقم مصري صحيح (01XXXXXXXXX)'
    if (age.newborn) {
      if (age.days < 0 || Number.isNaN(age.days)) next.age = 'أدخل عدد الأيام'
      else if (age.days > 60) next.age = 'حديث الولادة = 60 يوم كحد أقصى'
    } else if (age.years < 0 || age.months < 0 || age.months > 11) {
      next.age = 'تحقق من السنوات والشهور'
    } else if (age.years === 0 && age.months === 0 && !age.newborn) {
      next.age = 'أدخل السن أو فعّل حديث الولادة'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const editing = Boolean(initial)

  const submit = (e: Event) => {
    e.preventDefault()
    if (!validate()) return
    onSave({
      name: name.trim(),
      gender,
      diagnosis: diagnosis.trim(),
      visitType: editing ? visitType : 'exam',
      visitDate: editing ? visitDate || todayISO() : todayISO(),
      phone: normalizePhone(phone),
      address: address.trim(),
      age: { ...age },
    })
  }

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-3 sm:p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        class="fade-in flex max-h-[min(92dvh,100%)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div class="flex shrink-0 items-center justify-between border-b border-slate-100 px-3 py-2 sm:px-5 sm:py-3">
          <h2 id={titleId} class="m-0 text-sm font-bold sm:text-lg">
            {editing ? 'تعديل بيانات المريض' : 'إضافة مريض'}
          </h2>
          <button
            type="button"
            class="btn btn-ghost !min-h-9 !w-9 !rounded-full !p-0 sm:!min-h-10 sm:!w-10"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <IconX size={16} />
          </button>
        </div>

        <form class="flex min-h-0 flex-1 flex-col overflow-hidden" onSubmit={submit} noValidate>
          <div class="patient-form-grid grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto overscroll-contain px-2.5 py-2.5 sm:gap-x-5 sm:gap-y-4 sm:px-5 sm:py-4">
            <Field label="اسم الطفل" error={errors.name} required>
              <input
                ref={firstRef}
                class={`input input-compact ${errors.name ? 'input-error' : ''}`}
                value={name}
                onInput={(e) => setName((e.target as HTMLInputElement).value)}
                autocomplete="name"
              />
            </Field>

            <fieldset class="m-0 border-0 p-0">
              <legend class="mb-1 text-xs font-bold text-ink sm:mb-1.5 sm:text-sm">
                النوع <span class="text-danger">*</span>
              </legend>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class={`btn !min-h-9 !rounded-lg !px-1.5 text-xs ring-2 transition-colors duration-150 sm:!min-h-10 sm:!rounded-xl sm:!px-2 sm:text-sm ${
                    gender === 'boy'
                      ? 'bg-boy-soft text-boy ring-boy'
                      : 'bg-white text-muted ring-slate-200'
                  }`}
                  onClick={() => setGender('boy')}
                  aria-pressed={gender === 'boy'}
                >
                  <IconBoy size={14} />
                  ولد
                </button>
                <button
                  type="button"
                  class={`btn !min-h-9 !rounded-lg !px-1.5 text-xs ring-2 transition-colors duration-150 sm:!min-h-10 sm:!rounded-xl sm:!px-2 sm:text-sm ${
                    gender === 'girl'
                      ? 'bg-girl-soft text-girl ring-girl'
                      : 'bg-white text-muted ring-slate-200'
                  }`}
                  onClick={() => setGender('girl')}
                  aria-pressed={gender === 'girl'}
                >
                  <IconGirl size={14} />
                  بنت
                </button>
              </div>
            </fieldset>

            <fieldset class="m-0 border-0 p-0">
              <legend class="mb-1 text-xs font-bold text-ink sm:mb-1.5 sm:text-sm">
                السن <span class="text-danger">*</span>
              </legend>
              <label class="mb-1.5 flex min-h-9 cursor-pointer items-center gap-2 rounded-xl bg-accent/40 px-2 py-1">
                <input
                  type="checkbox"
                  class="h-4 w-4 accent-primary"
                  checked={age.newborn}
                  onChange={(e) =>
                    setAge((a) => ({
                      ...a,
                      newborn: (e.target as HTMLInputElement).checked,
                      years: 0,
                      months: 0,
                      days: (e.target as HTMLInputElement).checked ? a.days || 0 : 0,
                    }))
                  }
                />
                <span class="text-xs font-bold sm:text-sm">حديث الولادة</span>
              </label>
              {age.newborn ? (
                <label class="min-w-0">
                  <span class="mb-0.5 block text-[10px] font-bold text-muted">اليوم</span>
                  <input
                    class={`input input-compact ${errors.age ? 'input-error' : ''}`}
                    type="number"
                    min={0}
                    max={60}
                    value={age.days || ''}
                    placeholder="يوم"
                    aria-label="اليوم"
                    onInput={(e) =>
                      setAge((a) => ({
                        ...a,
                        days: Number((e.target as HTMLInputElement).value) || 0,
                      }))
                    }
                  />
                </label>
              ) : (
                <div class="grid grid-cols-2 gap-1.5">
                  <label class="min-w-0">
                    <span class="mb-0.5 block text-[10px] font-bold text-muted">السنة</span>
                    <input
                      class={`input input-compact ${errors.age ? 'input-error' : ''}`}
                      type="number"
                      min={0}
                      max={18}
                      value={age.years || ''}
                      placeholder="سنة"
                      aria-label="السنة"
                      onInput={(e) =>
                        setAge((a) => ({
                          ...a,
                          years: Number((e.target as HTMLInputElement).value) || 0,
                        }))
                      }
                    />
                  </label>
                  <label class="min-w-0">
                    <span class="mb-0.5 block text-[10px] font-bold text-muted">الشهر</span>
                    <input
                      class="input input-compact"
                      type="number"
                      min={0}
                      max={11}
                      value={age.months || ''}
                      placeholder="شهر"
                      aria-label="الشهر"
                      onInput={(e) =>
                        setAge((a) => ({
                          ...a,
                          months: Number((e.target as HTMLInputElement).value) || 0,
                        }))
                      }
                    />
                  </label>
                </div>
              )}
              {errors.age && <p class="mt-1 m-0 text-xs text-danger">{errors.age}</p>}
            </fieldset>

            <div class="flex min-w-0 flex-col gap-2">
              <Field label="العنوان">
                <input
                  class="input input-compact"
                  value={address}
                  onInput={(e) => setAddress((e.target as HTMLInputElement).value)}
                  autocomplete="street-address"
                  placeholder="العنوان"
                />
              </Field>
              <Field label="رقم التليفون" error={errors.phone} required>
                <input
                  class={`input input-compact text-left ${errors.phone ? 'input-error' : ''}`}
                  dir="ltr"
                  inputMode="tel"
                  value={phone}
                  onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
                  placeholder="01XXXXXXXXX"
                  autocomplete="tel"
                />
              </Field>
            </div>

            <div class="col-span-2">
              <Field label="التشخيص">
                <input
                  class="input input-compact"
                  value={diagnosis}
                  onInput={(e) => setDiagnosis((e.target as HTMLInputElement).value)}
                  placeholder="التشخيص..."
                />
              </Field>
            </div>
          </div>

          <div class="mt-auto flex shrink-0 gap-2 border-t border-slate-100 px-2.5 py-2 sm:gap-3 sm:px-5 sm:py-3">
            <button type="submit" class="btn btn-primary flex-1 !min-h-10 text-sm sm:!min-h-11">
              حفظ
            </button>
            <button
              type="button"
              class="btn btn-ghost flex-1 !min-h-10 text-sm sm:!min-h-11"
              onClick={onClose}
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({
  label,
  error,
  required,
  hint,
  children,
}: {
  label: string
  error?: string
  required?: boolean
  hint?: string
  children: ComponentChildren
}) {
  return (
    <div class="min-w-0">
      <div class="mb-1 flex items-baseline gap-1 text-xs font-bold text-ink sm:mb-1.5 sm:gap-2 sm:text-sm">
        <span>
          {label}
          {required && <span class="text-danger"> *</span>}
        </span>
        {hint && (
          <span class="font-normal text-muted text-[10px]" dir="ltr">
            {hint}
          </span>
        )}
      </div>
      {children}
      {error && (
        <p class="mt-0.5 m-0 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
