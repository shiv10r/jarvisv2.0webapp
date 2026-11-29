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

// A digit run can hold a card plus a CVV or expiry. Try group-aligned windows of 13 to 19 digits, longest first.
function maskCards(run: string, tag: (kind: string) => string): string {
  const groups = [...run.matchAll(/\d+/g)].map((g) => ({ start: g.index, end: g.index + g[0].length, d: g[0] }))
  if (groups.length > 30) return run
  let out = ''
  let pos = 0
  let i = 0
  while (i < groups.length) {
    let hit = -1
    let digits = ''
    for (let j = i; j < groups.length; j++) {
      digits += groups[j].d
      if (digits.length > 19) break
      if (digits.length >= 13 && luhn(digits)) hit = j
    }
    if (hit < 0) { i++; continue }
    out += run.slice(pos, groups[i].start) + tag('card')
    pos = groups[hit].end
    i = hit + 1
  }
  return out + run.slice(pos)
}

export function redactPII(text: string): { text: string; counts: Record<string, number> } {
  const counts: Record<string, number> = {}
  const tag = (kind: string) => { counts[kind] = (counts[kind] ?? 0) + 1; return `[${kind}]` }
  // Anchored and bounded so a long run without an @ is scanned once (no quadratic backtracking).
  let s = text.replace(/(?<![A-Z0-9._%+-])[A-Z0-9._%+-]{1,64}@[A-Z0-9.-]{1,253}\.[A-Z]{2,24}/gi, () => tag('email'))
  s = s.replace(/(?<!\d)\d(?:[ -]?\d){11,60}(?!\d)/g, (m) => maskCards(m, tag))
  s = s.replace(/(?<!\d[ -]?)[2-9]\d{3}[ -]\d{4}[ -]\d{4}(?![ -]?\d)/g, () => tag('aadhaar'))
  s = s.replace(/(?<!\d)(?:(?:\+?91|0)[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g, () => tag('phone'))
  s = s.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, () => tag('pan'))
  return { text: s, counts }
}
