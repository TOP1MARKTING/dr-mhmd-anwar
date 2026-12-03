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
