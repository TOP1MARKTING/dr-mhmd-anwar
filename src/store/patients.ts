import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage'
import { db, storage } from '../lib/firebase'
import type { Patient, PatientFile, AgeInput, Gender, VisitType } from '../types'
import { buildSearchIndex } from '../utils/age'
import { uid } from '../utils/id'
import { todayISO } from '../utils/visit'

type Listener = () => void

let patients: Patient[] = []
let ready = false
let unsub: Unsubscribe | null = null
const listeners = new Set<Listener>()

function emit(): void {
  listeners.forEach((l) => l())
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
  const gender: Gender = raw.gender === 'girl' ? 'girl' : 'boy'
  const visitType: VisitType = raw.visitType === 'followup' ? 'followup' : 'exam'
  const files = Array.isArray(raw.files) ? (raw.files as PatientFile[]) : []

  return {
    id,
    name,
    gender,
    diagnosis,
    visitType,
    visitDate: String(raw.visitDate || todayISO()),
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
    visitType: p.visitType,
    visitDate: p.visitDate,
    phone: p.phone,
    address: p.address,
    age: p.age,
    createdAt: p.createdAt,
    files: p.files,
  }
}

export function startPatientsSync(): void {
  if (unsub) return
  ready = false
  patients = []
  emit()

  unsub = onSnapshot(
    collection(db, 'patients'),
    (snap) => {
      patients = snap.docs.map((d) => normalizeOne(d.id, d.data() as Record<string, unknown>))
      ready = true
      emit()
    },
    () => {
      ready = true
      emit()
    },
  )
}

export function stopPatientsSync(): void {
  if (unsub) {
    unsub()
    unsub = null
  }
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
  return patients.find((p) => p.id === id)
}

export interface PatientDraft {
  name: string
  gender: Gender
  diagnosis: string
  visitType: VisitType
  visitDate: string
  phone: string
  address: string
  age: AgeInput
}

export async function addPatient(draft: PatientDraft): Promise<Patient> {
  const patient: Patient = {
    id: uid('p'),
    name: draft.name.trim(),
    gender: draft.gender,
    diagnosis: draft.diagnosis.trim(),
    visitType: draft.visitType,
    visitDate: draft.visitDate || todayISO(),
    phone: draft.phone.trim(),
    address: draft.address.trim(),
    age: { ...draft.age },
    createdAt: new Date().toISOString(),
    files: [],
    searchIndex: buildSearchIndex(draft.name, draft.phone, draft.diagnosis),
  }
  await setDoc(doc(db, 'patients', patient.id), toFirestore(patient))
  return patient
}

export async function updatePatient(id: string, draft: PatientDraft): Promise<void> {
  await updateDoc(doc(db, 'patients', id), {
    name: draft.name.trim(),
    gender: draft.gender,
    diagnosis: draft.diagnosis.trim(),
    visitType: draft.visitType,
    visitDate: draft.visitDate || todayISO(),
    phone: draft.phone.trim(),
    address: draft.address.trim(),
    age: { ...draft.age },
  })
}

/** تسجيل زيارة إعادة لليوم */
export async function markFollowupToday(id: string): Promise<void> {
  await updateDoc(doc(db, 'patients', id), {
    visitType: 'followup' as VisitType,
    visitDate: todayISO(),
  })
}

export async function addFile(patientId: string, file: PatientFile): Promise<void> {
  const patient = getPatient(patientId)
  if (!patient) throw new Error('patient not found')
  const files = [file, ...patient.files]
  await updateDoc(doc(db, 'patients', patientId), { files })
}

export async function updateFileNote(
  patientId: string,
  fileId: string,
  note: string,
): Promise<void> {
  const patient = getPatient(patientId)
  if (!patient) return
  const files = patient.files.map((f) => (f.id === fileId ? { ...f, note } : f))
  await updateDoc(doc(db, 'patients', patientId), { files })
}

export async function deleteFile(patientId: string, fileId: string): Promise<void> {
  const patient = getPatient(patientId)
  if (!patient) return
  const target = patient.files.find((f) => f.id === fileId)
  if (target?.storagePath) {
    try {
      await deleteObject(ref(storage, target.storagePath))
    } catch {
      /* قد يكون الملف محذوفاً مسبقاً */
    }
  }
  const files = patient.files.filter((f) => f.id !== fileId)
  await updateDoc(doc(db, 'patients', patientId), { files })
}

/** رفع ملف إلى Storage ثم حفظ الميتاداتا في Firestore */
export async function uploadPatientFile(
  patientId: string,
  kind: PatientFile['kind'],
  file: File,
  thumbUrl: string,
  isPdf: boolean,
): Promise<PatientFile> {
  const { normalizeUploadFile } = await import('../utils/fileNormalize')
  const normalized = normalizeUploadFile(file)
  const contentType = normalized.type || (isPdf ? 'application/pdf' : 'image/jpeg')

  if (normalized.size > 20 * 1024 * 1024) {
    throw new Error('file too large')
  }

  const fileId = uid('f')
  const safeName = normalized.name.replace(/[^\w.\-ء-ي]+/g, '_') || 'file'
  const storagePath = `patients/${patientId}/${kind}/${fileId}_${safeName}`
  const storageRef = ref(storage, storagePath)
  await uploadBytes(storageRef, normalized, { contentType })
  const url = await getDownloadURL(storageRef)

  // قص الـ thumbnail لو كبير عشان ما يتخطاش حجم مستند Firestore
  const safeThumb = thumbUrl.length > 180_000 ? '' : thumbUrl

  const entry: PatientFile = {
    id: fileId,
    kind,
    name: normalized.name,
    mime: contentType,
    uploadedAt: new Date().toISOString(),
    note: '',
    thumbUrl: safeThumb,
    isPdf,
    url,
    storagePath,
  }
  await addFile(patientId, entry)
  return entry
}

/** حذف كل المرضى من Firestore (وملفات Storage المرتبطة إن وُجدت) */
export async function deleteAllPatients(): Promise<number> {
  const snap = await getDocs(collection(db, 'patients'))
  let count = 0

  for (const d of snap.docs) {
    const data = d.data() as { files?: PatientFile[] }
    const files = Array.isArray(data.files) ? data.files : []
    for (const f of files) {
      if (f.storagePath) {
        try {
          await deleteObject(ref(storage, f.storagePath))
        } catch {
          /* ignore missing */
        }
      }
    }
  }

  // حذف المستندات على دفعات (حد Firestore 500)
  const docs = snap.docs
  for (let i = 0; i < docs.length; i += 450) {
    const batch = writeBatch(db)
    const chunk = docs.slice(i, i + 450)
    for (const d of chunk) {
      batch.delete(d.ref)
      count++
    }
    await batch.commit()
  }

  patients = []
  emit()
  return count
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
  const q = query.trim().toLowerCase()
  const today = todayISO()
  let list = patients

  if (q) list = list.filter((p) => p.searchIndex.includes(q))

  if (visitFilter === 'today') list = list.filter((p) => p.visitDate === today)
  else if (visitFilter === 'exam') list = list.filter((p) => p.visitType === 'exam')
  else if (visitFilter === 'followup') list = list.filter((p) => p.visitType === 'followup')

  return [...list].sort((a, b) => {
    if (a.visitDate !== b.visitDate) return a.visitDate.localeCompare(b.visitDate)
    return a.name.localeCompare(b.name, 'ar')
  })
}
