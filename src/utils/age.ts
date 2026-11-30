import type { AgeInput } from '../types'

function dual(n: number, one: string, two: string, many: string): string {
  if (n === 1) return one
  if (n === 2) return two
  if (n >= 3 && n <= 10) return `${n} ${many}`
  return `${n} ${one}`
}

/** Human-readable Arabic age, e.g. "سنة وشهرين" / "15 يوم" */
export function formatAge(age: AgeInput): string {
  if (age.newborn || (age.years === 0 && age.months === 0)) {
    const d = Math.max(age.days, 0)
    if (d === 0) return 'حديث الولادة'
    return dual(d, 'يوم', 'يومين', 'أيام')
  }

  const parts: string[] = []
  if (age.years > 0) {
    parts.push(dual(age.years, 'سنة', 'سنتين', 'سنوات'))
  }
  if (age.months > 0) {
    parts.push(dual(age.months, 'شهر', 'شهرين', 'أشهر'))
  }
  if (parts.length === 0) return 'حديث الولادة'
  if (parts.length === 1) return parts[0]
  return `${parts[0]} و${parts[1]}`
}

export function buildSearchIndex(name: string, phone: string, diagnosis = ''): string {
  return `${name} ${phone} ${diagnosis}`.toLowerCase().trim()
}
