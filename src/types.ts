export type FileKind = 'prescription' | 'lab' | 'xray'

export interface PatientFile {
  id: string
  kind: FileKind
  name: string
  mime: string
  uploadedAt: string
  note: string
  /** Small JPEG data-URL thumbnail (never full-size in list) */
  thumbUrl: string
  isPdf: boolean
  /** رابط الملف من Firebase Storage */
  url?: string
  /** مسار التخزين لحذف الملف لاحقاً */
  storagePath?: string
}

export interface AgeInput {
  /** When true, age is stored in days only */
  newborn: boolean
  years: number
  months: number
  days: number
}

export type Gender = 'boy' | 'girl'

/** كشف أول مرة أو إعادة */
export type VisitType = 'exam' | 'followup'

export interface Patient {
  id: string
  name: string
  gender: Gender
  /** التشخيص — اختياري */
  diagnosis: string
  /** نوع الزيارة: كشف | إعادة */
  visitType: VisitType
  /** يوم الكشف أو الإعادة YYYY-MM-DD */
  visitDate: string
  phone: string
  address: string
  age: AgeInput
  createdAt: string
  files: PatientFile[]
  /** Precomputed search haystack (lowercase name + phone + diagnosis) */
  searchIndex: string
}

export type TabId = FileKind
