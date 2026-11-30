export function maskSecret(s: string): string {
  if (typeof s !== 'string') return ''

  const chars = Array.from(s)
  if (chars.length === 0) return ''
  if (chars.length <= 4) return '•'.repeat(chars.length)

  const bullets = Math.min(chars.length - 4, 4)
  return '•'.repeat(bullets) + chars.slice(-4).join('')
}
