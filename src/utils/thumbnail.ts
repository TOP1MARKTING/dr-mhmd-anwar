const MAX = 240
const QUALITY = 0.7

/** Create a small JPEG thumbnail via canvas. PDFs get an empty thumb. */
export async function createThumbnail(file: File): Promise<{ thumbUrl: string; isPdf: boolean }> {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return { thumbUrl: '', isPdf: true }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImage(objectUrl)
    const { w, h } = fit(img.naturalWidth, img.naturalHeight, MAX)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return { thumbUrl: '', isPdf: false }
    ctx.drawImage(img, 0, 0, w, h)
    return { thumbUrl: canvas.toDataURL('image/jpeg', QUALITY), isPdf: false }
  } catch {
    return { thumbUrl: '', isPdf: false }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function fit(sw: number, sh: number, max: number): { w: number; h: number } {
  if (sw <= max && sh <= max) return { w: sw || max, h: sh || max }
  const r = Math.min(max / sw, max / sh)
  return { w: Math.round(sw * r), h: Math.round(sh * r) }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('image load failed'))
    img.src = src
  })
}

/** Session-only full-size blob URLs for lightbox (keyed by file id) */
const fullUrls = new Map<string, string>()

export function setFullUrl(fileId: string, file: File): string {
  const prev = fullUrls.get(fileId)
  if (prev) URL.revokeObjectURL(prev)
  const url = URL.createObjectURL(file)
  fullUrls.set(fileId, url)
  return url
}

export function getFullUrl(fileId: string): string | undefined {
  return fullUrls.get(fileId)
}

export function revokeFullUrl(fileId: string): void {
  const url = fullUrls.get(fileId)
  if (url) {
    URL.revokeObjectURL(url)
    fullUrls.delete(fileId)
  }
}

export function revokeAllFullUrls(): void {
  for (const url of fullUrls.values()) URL.revokeObjectURL(url)
  fullUrls.clear()
}
