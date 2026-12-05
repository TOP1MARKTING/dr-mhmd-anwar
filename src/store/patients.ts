import type { Unsubscribe } from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import type { Patient, PatientFile, PatientVisit, AgeInput, Gender, VisitType } from '../types'
import { buildSearchIndex, normalizeArabicSearch } from '../utils/age'
import { uid } from '../utils/id'
import { todayISO } from '../utils/visit'

type Listener = () => void

// Firestore SDK is loaded on demand (see lib/firebase getDb),
// so the login screen never downloads it.

// Lightweight list store: metadata only (no heavy image data URLs).
// Full image data lives in `fileData` and is merged only on demand.
const patientMap = new Map<string, Patient>()
let patients: Patient[] = []
let ready = false
let unsub: Unsubscribe | null = null
let syncGen = 0
const listeners = new Set<Listener>()

// fileId -> full data URL of legacy files stored inline in the patient doc
// (kept out of the list rows; re-attached on every write)
const fileData = new Map<string, string>()

// fileId -> full data URL loaded from the separate `blobs` docs.
// Never written back into the patient doc.
const blobCache = new Map<string, string>()

function emit(): void {
  listeners.forEach((l) => l())
}

function comparePatients(a: Patient, b: Patient): number {
  if (a.visitDate !== b.visitDate) return a.visitDate.localeCompare(b.visitDate)
  return a.name.localeCompare(b.name, 'ar')
}

function rebuildSorted(): void {
  // New array reference only when the underlying set actually changes,
  // so memoized cards keep their previous props.
  patients = [...patientMap.values()].sort(comparePatients)
}

function clearPatientFiles(patient: Patient | undefined): void {
  if (!patient) return
  for (const f of patient.files) {
    if (f.id) fileData.delete(f.id)
  }
}

function isVisitDate(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
}

/** سجل الزيارات من Firestore — ولو مش موجود (مرضى قديمين) نشتقّه من آخر زيارة */
function parseVisits(raw: Record<string, unknown>, visitDate: string, _visitType: VisitType): PatientVisit[] {
  const list = Array.isArray(raw.visits) ? (raw.visits as unknown[]) : []
  // زيارة واحدة بس في اليوم — لو فيه كشف وإعادة لنفس اليوم نفضّل الكشف
  const byDate = new Map<string, VisitType>()
  for (const v of list) {
    if (!v || typeof v !== 'object') continue
    const r = v as Record<string, unknown>
    if (!isVisitDate(r.date)) continue
    const next: VisitType = r.type === 'followup' ? 'followup' : 'exam'
    const prev = byDate.get(r.date)
    if (!prev || prev === 'followup') byDate.set(r.date, next)
    if (next === 'exam') byDate.set(r.date, 'exam')
  }
  if (byDate.size === 0) {
    // أول زيارة دايمًا كشف حتى لو الحقل الحالي مكتوب إعادة بالغلط
    byDate.set(visitDate, 'exam')
  }
  const visits = [...byDate.entries()].map(([date, type]) => ({ date, type }))
  visits.sort((a, b) => a.date.localeCompare(b.date))
  // قاعدة ثابتة: أول زيارة في السجل = كشف
  if (visits.length > 0) visits[0] = { date: visits[0].date, type: 'exam' }
  return visits
}

function normalizeOne(id: string, raw: Record<string, unknown>): Patient {
  const ageRaw = (raw.age as AgeInput | undefined) ?? {
    newborn: false,
    years: 0,
    months: 0,
    days: 0,
  }
  const name = String(raw.name ?? '')
  const phone = String(raw.phone ?? '')
  const diagnosis = String(raw.diagnosis ?? '')
  const history = String(raw.history ?? '')
  const gender: Gender = raw.gender === 'girl' ? 'girl' : 'boy'
  const rawVisitType: VisitType = raw.visitType === 'followup' ? 'followup' : 'exam'
  const rawVisitDate = String(raw.visitDate || todayISO())
  const visits = parseVisits(raw, rawVisitDate, rawVisitType)
  // نوع/تاريخ الزيارة الحالية من آخر زيارة في السجل بعد التصحيح
  const lastVisit = visits[visits.length - 1]
  const visitType: VisitType = lastVisit?.type ?? 'exam'
  const visitDate = lastVisit?.date ?? rawVisitDate
  const rawFiles = Array.isArray(raw.files) ? (raw.files as PatientFile[]) : []

  // Split heavy data URLs out of the list row.
  const files: PatientFile[] = rawFiles.map((f) => {
    const url = typeof f.url === 'string' ? f.url : ''
    if (url.startsWith('data:')) {
      fileData.set(f.id, url)
      const { url: _ignored, ...rest } = f
      return { ...rest, thumbUrl: f.thumbUrl ?? '' }
    }
    return f
  })

  return {
    id,
    name,
    gender,
    diagnosis,
    history,
    visitType,
    visitDate,
    visits,
    phone,
    address: String(raw.address ?? ''),
    age: {
      newborn: Boolean(ageRaw.newborn),
      years: Number(ageRaw.years) || 0,
      months: Number(ageRaw.months) || 0,
      days: Number(ageRaw.days) || 0,
    },
    createdAt: String(raw.createdAt || new Date().toISOString()),
    files,
    searchIndex: buildSearchIndex(name, phone, diagnosis),
  }
}

function toFirestore(p: Patient): Record<string, unknown> {
  return {
    name: p.name,
    gender: p.gender,
    diagnosis: p.diagnosis,
    history: p.history,
    visitType: p.visitType,
    visitDate: p.visitDate,
    visits: p.visits,
    phone: p.phone,
    address: p.address,
    age: p.age,
    createdAt: p.createdAt,
    files: withFullData(p.files),
  }
}

// Re-attach full data URLs before any Firestore write.
function withFullData(files: PatientFile[]): PatientFile[] {
  return files.map((f) => {
    const full = fileData.get(f.id)
    if (full) return { ...f, url: full }
    return f
  })
}

export function getFileDataUrl(fileId: string): string | undefined {
  return fileData.get(fileId)
}

export function startPatientsSync(): void {
  if (unsub) return
  const gen = ++syncGen
  ready = false
  patientMap.clear()
  fileData.clear()
  blobCache.clear()
  patients = []
  emit()

  void (async () => {
    const [fs, db] = await Promise.all([import('firebase/firestore'), getDb()])
    if (gen !== syncGen) return // stopped while loading
    const { collection, onSnapshot } = fs
    unsub = onSnapshot(
      collection(db, 'patients'),
      (snap) => {
        const changes = snap.docChanges()
        if (changes.length === 0 && ready) {
          // Metadata-only tick — no need to re-render the list.
          return
        }
        for (const change of changes) {
          const id = change.doc.id
          if (change.type === 'removed') {
            clearPatientFiles(patientMap.get(id))
            patientMap.delete(id)
          } else {
            const prev = patientMap.get(id)
            if (prev) clearPatientFiles(prev)
            patientMap.set(id, normalizeOne(id, change.doc.data() as Record<string, unknown>))
          }
        }
        rebuildSorted()
        ready = true
        emit()
      },
      () => {
        ready = true
        emit()
      },
    )
  })()
}

export function stopPatientsSync(): void {
  syncGen++
  if (unsub) {
    unsub()
    unsub = null
  }
  patientMap.clear()
  fileData.clear()
  blobCache.clear()
  patients = []
  ready = false
  emit()
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getPatients(): Patient[] {
  return patients
}

export function isPatientsReady(): boolean {
  return ready
}

export function getPatient(id: string): Patient | undefined {
  return patientMap.get(id)
}

export interface PatientDraft {
  name: string
  gender: Gender
  visitType: VisitType
  visitDate: string
  phone: string
  address: string
  age: AgeInput
}

export async function addPatient(draft: PatientDraft): Promise<Patient> {
  const [{ setDoc, doc }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  const firstVisit: PatientVisit = {
    date: draft.visitDate || todayISO(),
    type: draft.visitType === 'followup' ? 'followup' : 'exam',
  }
  const patient: Patient = {
    id: uid('p'),
    name: draft.name.trim(),
    gender: draft.gender,
    diagnosis: '',
    history: '',
    visitType: firstVisit.type,
    visitDate: firstVisit.date,
    visits: [firstVisit],
    phone: draft.phone.trim(),
    address: draft.address.trim(),
    age: { ...draft.age },
    createdAt: new Date().toISOString(),
    files: [],
    searchIndex: buildSearchIndex(draft.name, draft.phone, ''),
  }
  await setDoc(doc(db, 'patients', patient.id), toFirestore(patient))
  return patient
}

export async function updatePatient(id: string, draft: PatientDraft): Promise<void> {
  const [{ updateDoc, doc }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  await updateDoc(doc(db, 'patients', id), {
    name: draft.name.trim(),
    gender: draft.gender,
    visitType: draft.visitType,
    visitDate: draft.visitDate || todayISO(),
    phone: draft.phone.trim(),
    address: draft.address.trim(),
    age: { ...draft.age },
  })
}

/** التشخيص يتعدّل من صفحة المريض فقط */
export async function updateDiagnosis(id: string, diagnosis: string): Promise<void> {
  const [{ updateDoc, doc }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  await updateDoc(doc(db, 'patients', id), { diagnosis: diagnosis.trim() })
}

/** التاريخ المرضي يتعدّل من صفحة المريض فقط */
export async function updateHistory(id: string, history: string): Promise<void> {
  const [{ updateDoc, doc }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  await updateDoc(doc(db, 'patients', id), { history: history.trim() })
}

/** تسجيل زيارة إعادة لليوم + إضافتها لسجل الزيارات — مينفعش زيارتين في نفس اليوم */
export async function markFollowupToday(id: string): Promise<void> {
  const today = todayISO()
  const patient = getPatient(id)
  if (patient && patient.visits.some((v) => v.date === today)) {
    throw new Error('already-visited-today')
  }
  const [{ updateDoc, doc }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  const patch: Record<string, unknown> = {
    visitType: 'followup' as VisitType,
    visitDate: today,
  }
  if (patient) {
    patch.visits = [...patient.visits, { date: today, type: 'followup' as VisitType }]
  }
  await updateDoc(doc(db, 'patients', id), patch)
}

export async function addFile(patientId: string, file: PatientFile): Promise<void> {
  const patient = getPatient(patientId)
  if (!patient) throw new Error('patient not found')
  const [{ updateDoc, doc }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  const files = withFullData([file, ...patient.files])
  await updateDoc(doc(db, 'patients', patientId), { files })
}

export async function updateFileNote(
  patientId: string,
  fileId: string,
  note: string,
): Promise<void> {
  const patient = getPatient(patientId)
  if (!patient) return
  const [{ updateDoc, doc }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  const files = withFullData(patient.files.map((f) => (f.id === fileId ? { ...f, note } : f)))
  await updateDoc(doc(db, 'patients', patientId), { files })
}

export async function deleteFile(patientId: string, fileId: string): Promise<void> {
  const patient = getPatient(patientId)
  if (!patient) return
  const target = patient.files.find((f) => f.id === fileId)
  const [{ updateDoc, doc, deleteDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getDb(),
  ])
  const files = withFullData(patient.files.filter((f) => f.id !== fileId))
  await updateDoc(doc(db, 'patients', patientId), { files })
  blobCache.delete(fileId)
  if (target?.inBlob) {
    // الصورة الكاملة في مستند منفصل — نمسحه (لو فشل مش مشكلة، المريض اتحدّث)
    await deleteDoc(doc(db, 'patients', patientId, 'blobs', fileId)).catch(() => {})
  }
}

/** أقصى عدد ملفات للمريض الواحد (البيانات الصغيرة + الصورة المصغّرة في مستند المريض) */
export const MAX_FILES_PER_PATIENT = 150
/** ميزانية مستند المريض نفسه (حد Firestore 1MB) */
const PATIENT_DOC_BUDGET = 900_000

/** جيب الصورة/الـ PDF الكامل: من الذاكرة، أو من مستند الصورة المنفصل عند الطلب */
export async function loadFileData(patientId: string, file: PatientFile): Promise<string> {
  const inline = fileData.get(file.id) ?? file.url
  if (inline) return inline
  const cached = blobCache.get(file.id)
  if (cached) return cached
  if (!file.inBlob) return ''
  const [{ getDoc, doc }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  const snap = await getDoc(doc(db, 'patients', patientId, 'blobs', file.id))
  const data = snap.exists() ? String((snap.data() as { data?: unknown }).data ?? '') : ''
  if (data) blobCache.set(file.id, data)
  return data
}

/**
 * ضغط الصورة/الملف وحفظه في Firestore المجاني:
 * الصورة الكاملة في مستند منفصل، وفي مستند المريض بيانات صغيرة + صورة مصغّرة بس.
 */
export async function uploadPatientFile(
  patientId: string,
  kind: PatientFile['kind'],
  file: File,
): Promise<PatientFile> {
  const patient = getPatient(patientId)
  if (!patient) throw new Error('patient not found')
  if (patient.files.length >= MAX_FILES_PER_PATIENT) throw new Error('too many files')

  const { prepareFirestoreFile } = await import('../utils/imageUpload')
  const prepared = await prepareFirestoreFile(file)

  // حجم مستند المريض الحالي (ملفات قديمة مخزنة جواه + الصور المصغّرة)
  const used = patient.files.reduce(
    (sum, f) => sum + (fileData.get(f.id)?.length ?? 0) + (f.thumbUrl?.length ?? 0) + 400,
    0,
  )
  if (used + prepared.thumbUrl.length + 400 > PATIENT_DOC_BUDGET) {
    throw new Error('patient doc full')
  }

  const fileId = uid('f')
  const [{ setDoc, doc, deleteDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getDb(),
  ])
  const blobRef = doc(db, 'patients', patientId, 'blobs', fileId)
  await setDoc(blobRef, { kind, data: prepared.dataUrl, createdAt: new Date().toISOString() })

  const entry: PatientFile = {
    id: fileId,
    kind,
    name: prepared.fileName,
    mime: prepared.mime,
    uploadedAt: new Date().toISOString(),
    note: '',
    thumbUrl: prepared.thumbUrl,
    isPdf: prepared.isPdf,
    inBlob: true,
  }
  try {
    await addFile(patientId, entry)
  } catch (err) {
    await deleteDoc(blobRef).catch(() => {})
    throw err
  }
  blobCache.set(fileId, prepared.dataUrl)
  return entry
}


/** حذف المريض نهائياً: مستند الصور المنفصلة الأول، وبعدين مستند المريض */
export async function deletePatient(id: string): Promise<void> {
  const [{ getDocs, collection, deleteDoc, doc, writeBatch }, db] = await Promise.all([
    import('firebase/firestore'),
    getDb(),
  ])
  const blobs = await getDocs(collection(db, 'patients', id, 'blobs'))
  for (let i = 0; i < blobs.docs.length; i += 400) {
    const batch = writeBatch(db)
    blobs.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref))
    await batch.commit()
  }
  await deleteDoc(doc(db, 'patients', id))
  const patient = patientMap.get(id)
  if (patient) {
    for (const f of patient.files) blobCache.delete(f.id)
  }
  clearPatientFiles(patient)
  patientMap.delete(id)
  rebuildSorted()
  emit()
}

export function countByKind(patient: Patient) {
  let prescriptions = 0
  let labs = 0
  let xrays = 0
  for (const f of patient.files) {
    if (f.kind === 'prescription') prescriptions++
    else if (f.kind === 'lab') labs++
    else xrays++
  }
  return { prescriptions, labs, xrays }
}

export type VisitFilter = 'all' | 'today' | 'exam' | 'followup'

export function filterPatients(query: string, visitFilter: VisitFilter = 'all'): Patient[] {
  const q = normalizeArabicSearch(query)
  const today = todayISO()
  // `patients` is already sorted — filtering preserves order, no re-sort needed.
  let list = patients

  if (q) list = list.filter((p) => p.searchIndex.includes(q))

  if (visitFilter === 'today') list = list.filter((p) => p.visitDate === today)
  else if (visitFilter === 'exam') list = list.filter((p) => p.visitType === 'exam')
  else if (visitFilter === 'followup') list = list.filter((p) => p.visitType === 'followup')

  return list
}
