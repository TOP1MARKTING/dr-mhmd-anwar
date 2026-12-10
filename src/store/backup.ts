import { getDb } from '../lib/firebase'
import type { Session } from './auth'
import type { PatientFile, VisitType } from '../types'

type JsonRecord = Record<string, unknown>
type FilePayload = {
  patientId: string
  patientName: string
  fileId: string
  kind: string
  note: string
  uploadedAt: string
  source: 'inline' | 'blob'
  mime: string
  dataUrl: string
}

export type BackupCounts = Record<string, number>

export interface BackupResult {
  fileName: string
  monthKey: string
  counts: BackupCounts
}

export function monthKeyOf(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return y + '-' + m
}

function monthFileName(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return 'backup-full-' + m + '-' + y + '.xlsx'
}

function isDoctorAdmin(session: Session): boolean {
  const email = session.email.toLowerCase()
  const user = session.username.toLowerCase()
  return user === 'doctor' || email.startsWith('doctor@') || email === 'mhmd@anwer.com'
}

async function getBackupLogForMonth(key: string): Promise<boolean> {
  try {
    const [{ collection, getDocs, limit, query, where }, db] = await Promise.all([
      import('firebase/firestore'),
      getDb(),
    ])
    const q = query(collection(db, 'backups'), where('monthKey', '==', key), limit(1))
    const snap = await getDocs(q)
    return !snap.empty
  } catch (err) {
    console.error('backup log check failed', err)
    return false
  }
}

export async function shouldForceMonthlyBackup(session: Session, now = new Date()): Promise<boolean> {
  if (!isDoctorAdmin(session)) return false
  const forceTest =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('forceBackup') === '1'
  if (!forceTest && now.getDate() !== 1) return false
  return !(await getBackupLogForMonth(monthKeyOf(now)))
}

function fileKindLabel(kind: PatientFile['kind']): string {
  if (kind === 'prescription') return 'روشتة'
  if (kind === 'lab') return 'تحليل'
  return 'أشعة'
}

function visitLabel(type: VisitType): string {
  return type === 'followup' ? 'إعادة' : 'كشف'
}

function imageExtFromMime(mime: string): 'png' | 'jpeg' | 'gif' | null {
  const m = mime.toLowerCase()
  if (m.includes('png')) return 'png'
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpeg'
  if (m.includes('gif')) return 'gif'
  return null
}

function parseDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  const m = /^data:([^;]+);base64,(.+)$/i.exec(dataUrl)
  if (!m) return null
  return { mime: m[1], base64: m[2] }
}

function downloadExcelBuffer(buffer: ArrayBuffer, fileName: string): void {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

async function buildWorkbookData() {
  const [{ collection, getDocs }, db] = await Promise.all([import('firebase/firestore'), getDb()])
  const patientsSnap = await getDocs(collection(db, 'patients'))

  const patientsSheet: JsonRecord[] = []
  const visitsSheet: JsonRecord[] = []
  const filesMetaSheet: JsonRecord[] = []
  const previewRows: FilePayload[] = []
  const seenFileIds = new Set<string>()

  for (const docSnap of patientsSnap.docs) {
    const raw = (docSnap.data() as JsonRecord) ?? {}
    const patientId = docSnap.id
    const files = Array.isArray(raw.files) ? (raw.files as PatientFile[]) : []
    const visits = Array.isArray(raw.visits)
      ? (raw.visits as Array<{ date?: string; type?: VisitType }>)
      : []

    patientsSheet.push({
      id: patientId,
      name: String(raw.name ?? ''),
      gender: String(raw.gender ?? ''),
      diagnosis: String(raw.diagnosis ?? ''),
      history: String(raw.history ?? ''),
      visitType: visitLabel(raw.visitType === 'followup' ? 'followup' : 'exam'),
      visitDate: String(raw.visitDate ?? ''),
      phone: String(raw.phone ?? ''),
      address: String(raw.address ?? ''),
      ageYears: Number((raw.age as JsonRecord | undefined)?.years ?? 0),
      ageMonths: Number((raw.age as JsonRecord | undefined)?.months ?? 0),
      ageDays: Number((raw.age as JsonRecord | undefined)?.days ?? 0),
      newborn: Boolean((raw.age as JsonRecord | undefined)?.newborn),
      createdAt: String(raw.createdAt ?? ''),
      filesCount: files.length,
      visitsCount: visits.length,
    })

    visits.forEach((v, index) => {
      visitsSheet.push({
        patientId,
        patientName: String(raw.name ?? ''),
        visitIndex: index + 1,
        date: String(v.date ?? ''),
        type: visitLabel(v.type === 'followup' ? 'followup' : 'exam'),
      })
    })

    files.forEach((f) => {
      filesMetaSheet.push({
        patientId,
        patientName: String(raw.name ?? ''),
        fileId: f.id,
        kind: fileKindLabel(f.kind),
        note: f.note ?? '',
        mime: f.mime ?? '',
        uploadedAt: f.uploadedAt ?? '',
        inBlob: Boolean(f.inBlob),
        isPdf: Boolean(f.isPdf),
      })
      if (typeof f.url === 'string' && f.url.startsWith('data:') && !seenFileIds.has(f.id)) {
        seenFileIds.add(f.id)
        previewRows.push({
          patientId,
          patientName: String(raw.name ?? ''),
          fileId: f.id,
          kind: fileKindLabel(f.kind),
          note: f.note ?? '',
          uploadedAt: f.uploadedAt ?? '',
          source: 'inline',
          mime: String(f.mime ?? ''),
          dataUrl: f.url,
        })
      }
    })

    const blobsSnap = await getDocs(collection(db, 'patients', patientId, 'blobs'))
    blobsSnap.docs.forEach((b) => {
      const blob = (b.data() as JsonRecord) ?? {}
      const dataUrl = String(blob.data ?? '')
      if (!dataUrl || seenFileIds.has(b.id)) return
      seenFileIds.add(b.id)
      const kindRaw = String(blob.kind ?? 'prescription')
      const kind =
        kindRaw === 'lab' || kindRaw === 'xray' || kindRaw === 'prescription'
          ? (kindRaw as PatientFile['kind'])
          : 'prescription'
      previewRows.push({
        patientId,
        patientName: String(raw.name ?? ''),
        fileId: b.id,
        kind: fileKindLabel(kind),
        note: '',
        uploadedAt: String(blob.createdAt ?? ''),
        source: 'blob',
        mime: String(dataUrl.split(';')[0]?.replace('data:', '') ?? ''),
        dataUrl,
      })
    })
  }

  return {
    patientsSheet,
    visitsSheet,
    filesMetaSheet,
    previewRows,
    counts: {
      patients: patientsSheet.length,
      visits: visitsSheet.length,
      files: filesMetaSheet.length,
      imagesEmbedded: previewRows.length,
    } as BackupCounts,
  }
}

function toSheetRows(rows: JsonRecord[]): JsonRecord[] {
  return rows.length ? rows : [{ info: 'empty' }]
}

async function loadExcelJS(): Promise<{ Workbook: new () => import('exceljs').Workbook }> {
  const mod = (await import('exceljs/dist/exceljs.min.js')) as unknown as {
    Workbook?: new () => import('exceljs').Workbook
    default?: { Workbook: new () => import('exceljs').Workbook }
  }
  const ExcelJS = mod.default ?? mod
  if (!ExcelJS.Workbook) throw new Error('exceljs-workbook-missing')
  return ExcelJS as { Workbook: new () => import('exceljs').Workbook }
}

export async function runFullExcelBackup(session: Session, now = new Date()): Promise<BackupResult> {
  console.info('[backup] start')
  const payload = await buildWorkbookData()
  console.info('[backup] data ready', payload.counts)

  const ExcelJS = await loadExcelJS()
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Clinic Backup'
  wb.created = new Date()

  const addJsonSheet = (name: string, rows: JsonRecord[]) => {
    const ws = wb.addWorksheet(name)
    const safe = toSheetRows(rows)
    const keys = Object.keys(safe[0] ?? {})
    ws.columns = keys.map((k) => ({
      header: k,
      key: k,
      width: Math.min(40, Math.max(12, k.length + 4)),
    }))
    safe.forEach((r) => {
      const cleaned: JsonRecord = {}
      for (const k of keys) {
        const v = r[k]
        cleaned[k] =
          typeof v === 'string' && v.length > 32000 ? v.slice(0, 200) + '...(truncated)' : v
      }
      ws.addRow(cleaned)
    })
  }

  addJsonSheet('Patients', payload.patientsSheet)
  addJsonSheet('Visits', payload.visitsSheet)
  addJsonSheet('FilesMeta', payload.filesMetaSheet)

  const preview = wb.addWorksheet('FilesPreview')
  preview.columns = [
    { header: 'patientId', key: 'patientId', width: 22 },
    { header: 'patientName', key: 'patientName', width: 24 },
    { header: 'fileId', key: 'fileId', width: 22 },
    { header: 'kind', key: 'kind', width: 12 },
    { header: 'uploadedAt', key: 'uploadedAt', width: 22 },
    { header: 'source', key: 'source', width: 10 },
    { header: 'note', key: 'note', width: 28 },
    { header: 'mime', key: 'mime', width: 18 },
    { header: 'preview', key: 'preview', width: 28 },
  ]

  let embedded = 0
  for (const rowData of payload.previewRows) {
    const row = preview.addRow({
      patientId: rowData.patientId,
      patientName: rowData.patientName,
      fileId: rowData.fileId,
      kind: rowData.kind,
      uploadedAt: rowData.uploadedAt,
      source: rowData.source,
      note: rowData.note,
      mime: rowData.mime,
      preview: '',
    })
    row.height = 100

    const parsed = parseDataUrl(rowData.dataUrl)
    const ext = parsed ? imageExtFromMime(parsed.mime || rowData.mime) : null
    if (!parsed || !ext) {
      preview.getCell('I' + row.number).value = 'PDF / غير قابل للمعاينة كصورة'
      continue
    }

    try {
      const imageId = wb.addImage({
        base64: parsed.base64,
        extension: ext,
      })
      preview.addImage(imageId, {
        tl: { col: 8.05, row: row.number - 0.9 },
        ext: { width: 130, height: 90 },
      })
      embedded++
    } catch (err) {
      console.error('embed image failed', rowData.fileId, err)
      preview.getCell('I' + row.number).value = 'تعذر عرض الصورة'
    }
  }

  payload.counts.imagesEmbedded = embedded
  console.info('[backup] images embedded', embedded)

  const fileName = monthFileName(now)
  const buffer = await wb.xlsx.writeBuffer()
  downloadExcelBuffer(buffer as ArrayBuffer, fileName)
  console.info('[backup] file downloaded', fileName)

  const monthKey = monthKeyOf(now)
  try {
    const [{ addDoc, collection }, db] = await Promise.all([import('firebase/firestore'), getDb()])
    await addDoc(collection(db, 'backups'), {
      monthKey,
      fileName,
      downloadedAt: new Date().toISOString(),
      downloadedByUid: session.uid,
      downloadedByEmail: session.email,
      counts: payload.counts,
      fullSnapshot: true,
      since: 'system-start',
    })
  } catch (err) {
    console.error('backup log failed', err)
  }

  return { fileName, monthKey, counts: payload.counts }
}
