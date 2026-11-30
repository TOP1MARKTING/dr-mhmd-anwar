/** Egyptian mobile: 01XXXXXXXXX (11 digits) */
export function isValidEgyptianPhone(phone: string): boolean {
  return /^01[0125][0-9]{8}$/.test(phone.trim())
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-]/g, '').trim()
}
