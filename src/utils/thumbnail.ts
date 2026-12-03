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

/**
 * حوّل data: URL (PDF/صورة) إلى blob URL — الفتح بـ data: مباشرة بيُحظر على الموبايل
 */
export function dataUrlToBlobUrl(dataUrl: string): string | null {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl)
  if (!match) return dataUrl.startsWith('blob:') ? dataUrl : null
  const mime = match[1] || 'application/octet-stream'
  const isBase64 = Boolean(match[2])
  const payload = match[3] ?? ''
  try {
    const bytes = isBase64
      ? Uint8Array.from(atob(payload), (c) => c.charCodeAt(0))
      : new TextEncoder().encode(decodeURIComponent(payload))
    const blob = new Blob([bytes], { type: mime })
    return URL.createObjectURL(blob)
  } catch {
    return null
  }
}
