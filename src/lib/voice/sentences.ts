const ABBR = /(?:\b(?:Mr|Mrs|Ms|Dr|vs|approx)|\be\.g|\bi\.e)\.$/i

export function splitSentences(text: string): string[] {
  const out: string[] = []
  let start = 0
  const re = /[.!?।]+["')\]]*(?=\s|$)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length
    const piece = text.slice(start, end).trim()
    if (ABBR.test(piece)) continue
    out.push(piece)
    start = end
  }
  const rest = text.slice(start).trim()
  if (rest) out.push(rest)
  return out.filter(Boolean)
}
