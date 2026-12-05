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
  /** data URL قديم مخزّن جوه مستند المريض (ملفات قديمة فقط) */
  url?: string
  /** الصورة الكاملة في مستند منفصل: patients/{id}/blobs/{fileId} */
  inBlob?: boolean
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

/** زيارة واحدة في سجل المريض */
export interface PatientVisit {
  /** يوم الزيارة YYYY-MM-DD */
  date: string
  type: VisitType
}

export interface Patient {
  id: string
  name: string
  gender: Gender
  /** التشخيص — اختياري */
  diagnosis: string
  /** التاريخ المرضي / History — اختياري */
  history: string
  /** نوع الزيارة: كشف | إعادة */
  visitType: VisitType
  /** يوم الكشف أو الإعادة YYYY-MM-DD */
  visitDate: string
  /** سجل الزيارات (الأقدم أولاً) — كشف عند الإضافة، وإعادة عند كل "جه إعادة" */
  visits: PatientVisit[]
  phone: string
  address: string
  age: AgeInput
  createdAt: string
  files: PatientFile[]
  /** Precomputed search haystack (lowercase name + phone + diagnosis) */
  searchIndex: string
}

export type TabId = FileKind
