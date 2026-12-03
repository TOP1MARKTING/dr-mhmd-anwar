import type { VisitType } from '../types'

/** تاريخ اليوم بصيغة YYYY-MM-DD (محلي) */
export function todayISO(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function visitTypeLabel(type: VisitType): string {
  return type === 'followup' ? 'إعادة' : 'كشف'
}

/** عرض تاريخ عربي مع أرقام لاتينية */
export function formatVisitDate(iso: string): string {
  try {
    const d = new Date(iso + 'T12:00:00')
    return d.toLocaleDateString('ar-EG-u-nu-latn', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
  } catch {
    return iso
  }
}

export function isToday(iso: string): boolean {
  return iso === todayISO()
}
