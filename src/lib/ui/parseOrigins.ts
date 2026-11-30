export function parseOrigins(csv: string): string[] {
  if (typeof csv !== 'string') return []

  const result: string[] = []
  const seen = new Set<string>()

  for (const part of csv.split(',')) {
    const value = part.trim()
    if (!value || value === '*') continue

    try {
      const url = new URL(value)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') continue
      if (url.pathname !== '' && url.pathname !== '/') continue
      if (url.search || url.hash || url.username || url.password) continue
      if (!url.hostname) continue

      const key = url.host.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      result.push(`${url.protocol}//${url.host}`)
    } catch {
      continue
    }
  }

  return result
}
