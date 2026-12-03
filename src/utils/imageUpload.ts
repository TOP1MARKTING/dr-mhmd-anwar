const THUMB_MAX = 140
const THUMB_QUALITY = 0.55
const SAVE_MAX = 800
const SAVE_QUALITY = 0.6
const IMAGE_TIMEOUT_MS = 10_000
/** حد الصورة المضغوطة (حروف الـ data URL) — بتتخزن في مستند Firestore (حد 1MB) */
const MAX_DATA_URL_CHARS = 400_000
/** أقصى حجم PDF: بعد base64 لازم يفضل أقل من 1MB (حد مستند Firestore) */
export const PDF_MAX_BYTES = 650_000

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = window.setTimeout(() => reject(new Error(`${label} timeout`)), ms)
    promise.then(
      (v) => {
        window.clearTimeout(t)
        resolve(v)
      },
      (e) => {
        window.clearTimeout(t)
        reject(e)
      },
    )
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('image load failed'))
    img.src = src
  })
}

function fit(sw: number, sh: number, max: number): { w: number; h: number } {
  const width = Math.max(1, sw || max)
  const height = Math.max(1, sh || max)
  if (width <= max && height <= max) return { w: width, h: height }
  const r = Math.min(max / width, max / height)
  return { w: Math.max(1, Math.round(width * r)), h: Math.max(1, Math.round(height * r)) }
}

function canvasToJpeg(img: HTMLImageElement, max: number, quality: number): string {
  const { w, h } = fit(img.naturalWidth, img.naturalHeight, max)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas')
  ctx.drawImage(img, 0, 0, w, h)
  let q = quality
  let dataUrl = canvas.toDataURL('image/jpeg', q)
  // صغّر الجودة لو لسه كبيرة عشان Firestore
  while (dataUrl.length > MAX_DATA_URL_CHARS && q > 0.28) {
    q -= 0.08
    dataUrl = canvas.toDataURL('image/jpeg', q)
  }
  if (dataUrl.length > MAX_DATA_URL_CHARS) {
    throw new Error('image too large for firestore')
  }
  return dataUrl
}

function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
}

function isHeic(file: File): boolean {
  const n = file.name.toLowerCase()
  return (
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    n.endsWith('.heic') ||
    n.endsWith('.heif')
  )
}

async function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('read failed'))
    reader.readAsDataURL(file)
  })
}

export interface PreparedFirestoreFile {
  fileName: string
  mime: string
  isPdf: boolean
  /** الصورة/الملف مضغوط كـ data URL للتخزين في Firestore */
  dataUrl: string
  thumbUrl: string
}

async function drawPair(file: File): Promise<{ dataUrl: string; thumbUrl: string }> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await withTimeout(loadImage(objectUrl), IMAGE_TIMEOUT_MS, 'image')
    const dataUrl = canvasToJpeg(img, SAVE_MAX, SAVE_QUALITY)
    let thumbUrl = ''
    try {
      thumbUrl = canvasToJpeg(img, THUMB_MAX, THUMB_QUALITY)
      if (thumbUrl.length > 80_000) thumbUrl = ''
    } catch {
      thumbUrl = ''
    }
    return { dataUrl, thumbUrl }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** تجهيز الملف للتخزين المجاني داخل Firestore (من غير Storage) */
export async function prepareFirestoreFile(file: File): Promise<PreparedFirestoreFile> {
  const baseName = file.name || `file-${Date.now()}`

  if (isPdfFile(file)) {
    if (file.size > PDF_MAX_BYTES) {
      throw new Error('pdf too large')
    }
    const dataUrl = await fileToDataUrl(file)
    return {
      fileName: baseName.toLowerCase().endsWith('.pdf') ? baseName : `${baseName}.pdf`,
      mime: 'application/pdf',
      isPdf: true,
      dataUrl,
      thumbUrl: '',
    }
  }

  let dataUrl: string
  let thumbUrl = ''
  try {
    // فك ترميز مرة واحدة — الـ HEIC بيشتغل على Safari اللي بيدعمها، ويفشل بصوت واضح على غيره
    const pair = await drawPair(file)
    dataUrl = pair.dataUrl
    thumbUrl = pair.thumbUrl
  } catch (err) {
    if (isHeic(file)) {
      throw new Error('heic unsupported')
    }
    throw err
  }

  const fileName = /\.jpe?g$/i.test(baseName)
    ? baseName
    : `${baseName.replace(/\.[^.]+$/, '') || `photo-${Date.now()}`}.jpg`

  return {
    fileName,
    mime: 'image/jpeg',
    isPdf: false,
    dataUrl,
    thumbUrl,
  }
}

export function uploadErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : ''
  if (msg === 'too many files') return 'وصل المريض للحد الأقصى من الملفات (150) — امسح ملفات قديمة'
  if (msg === 'patient doc full') return 'سجل المريض امتلأ — امسح ملفات قديمة وحاول تاني'
  if (msg === 'pdf too large') return 'ملف PDF كبير (الحد 650KB) — صوّر الصفحة كصورة بدل PDF'
  if (msg === 'heic unsupported') return 'صورة iPhone بصيغة HEIC — غيّر الكاميرا إلى JPG أو صوّر من المعرض'
  if (msg === 'image too large for firestore') return 'الصورة كبيرة جدًا بعد الضغط — صوّر من أقرب'
  if (msg.includes('timeout')) return 'الصورة اتأخرت — حاول تاني'
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : ''
  if (code.includes('permission-denied')) return 'مرفوض من Firestore — راجع القواعد وتسجيل الدخول'
  return 'تعذر حفظ الملف في Firestore'
}
