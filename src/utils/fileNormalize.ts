/** توحيد نوع الملف قبل الرفع (كاميرا الموبايل أحياناً ترجع type فاضي) */
export function normalizeUploadFile(file: File): File {
  const name = file.name || `capture-${Date.now()}.jpg`
  const lower = name.toLowerCase()
  const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf')

  if (isPdf) {
    if (file.type === 'application/pdf') return file
    return new File([file], lower.endsWith('.pdf') ? name : `${name}.pdf`, {
      type: 'application/pdf',
      lastModified: file.lastModified,
    })
  }

  if (file.type && file.type.startsWith('image/')) return file

  let type = 'image/jpeg'
  let finalName = name
  if (lower.endsWith('.png')) type = 'image/png'
  else if (lower.endsWith('.webp')) type = 'image/webp'
  else if (lower.endsWith('.gif')) type = 'image/gif'
  else if (lower.endsWith('.heic') || lower.endsWith('.heif')) type = 'image/heic'
  else if (!/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(name)) {
    finalName = `${name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`
  }

  return new File([file], finalName, {
    type,
    lastModified: file.lastModified || Date.now(),
  })
}

export function isAllowedUpload(file: File): boolean {
  const t = file.type
  const n = file.name.toLowerCase()
  return (
    t.startsWith('image/') ||
    t === 'application/pdf' ||
    n.endsWith('.pdf') ||
    n.endsWith('.jpg') ||
    n.endsWith('.jpeg') ||
    n.endsWith('.png') ||
    n.endsWith('.webp') ||
    n.endsWith('.heic') ||
    n.endsWith('.heif') ||
    !t // كاميرا بدون MIME — نقبل ونطبّع لاحقاً
  )
}
