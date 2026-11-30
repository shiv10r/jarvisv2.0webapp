export function maskSecret(s: string): string {
  if (typeof s !== 'string') return ''

  const chars = Array.from(s)
  if (chars.length === 0) return ''
  if (chars.length < 12) return '•'.repeat(Math.min(chars.length, 8)) // a short secret is mostly its last 4: reveal nothing

  const bullets = Math.min(chars.length - 4, 4)
  return '•'.repeat(bullets) + chars.slice(-4).join('')
}
