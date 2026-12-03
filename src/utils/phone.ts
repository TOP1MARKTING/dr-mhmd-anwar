/** Egyptian mobile: 01XXXXXXXXX (11 digits) */
export function isValidEgyptianPhone(phone: string): boolean {
  return /^01[0125][0-9]{8}$/.test(phone.trim())
}

/** تحويل الأرقام العربية ٠١٢٣ إلى لاتينية */
function toWesternDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
}

/**
 * توحيد رقم التليفون بصيغة محلية 01XXXXXXXXX
 * يقبل: +2010..., 002010..., 2010..., أرقام عربية، مسافات، شرطات
 */
export function normalizePhone(phone: string): string {
  let v = toWesternDigits(phone).replace(/[\s\-()]/g, '').trim()
  if (v.startsWith('+')) v = v.slice(1)
  if (v.startsWith('0020')) v = '0' + v.slice(4)
  else if (v.startsWith('20') && v.length === 12) v = '0' + v.slice(2)
  return v
}
