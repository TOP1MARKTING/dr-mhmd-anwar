export function isAllowedUpload(file: File): boolean {
  const t = file.type
  const n = file.name.toLowerCase()
  return (
    t.startsWith('image/') ||
    n.endsWith('.jpg') ||
    n.endsWith('.jpeg') ||
    n.endsWith('.png') ||
    n.endsWith('.webp') ||
    n.endsWith('.gif') ||
    n.endsWith('.heic') ||
    n.endsWith('.heif') ||
    (!t && !n.endsWith('.pdf')) // كاميرا بدون MIME — نقبل ونطبّع لاحقاً
  )
}
