function luhn(digits: string): boolean {
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i])
    if (double) { d *= 2; if (d > 9) d -= 9 }
    sum += d
    double = !double
  }
  return sum % 10 === 0
}

export function redactPII(text: string): { text: string; counts: Record<string, number> } {
  const counts: Record<string, number> = {}
  const tag = (kind: string) => { counts[kind] = (counts[kind] ?? 0) + 1; return `[${kind}]` }
  let s = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, () => tag('email'))
  s = s.replace(/(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g, (m) => {
    const digits = m.replace(/\D/g, '')
    return digits.length >= 13 && digits.length <= 19 && luhn(digits) ? tag('card') : m
  })
  s = s.replace(/(?<!\d[ -]?)[2-9]\d{3}[ -]\d{4}[ -]\d{4}(?![ -]?\d)/g, () => tag('aadhaar'))
  s = s.replace(/(?<!\d)(?:(?:\+?91|0)[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g, () => tag('phone'))
  s = s.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, () => tag('pan'))
  return { text: s, counts }
}
