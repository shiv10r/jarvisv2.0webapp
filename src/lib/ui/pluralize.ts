export function pluralize(n: number, one: string, many?: string): string {
  const count = typeof n === 'number' && Number.isFinite(n) ? n : 0
  const singular = typeof one === 'string' ? one : 'item'
  const plural = many === undefined ? `${singular}s` : typeof many === 'string' ? many : `${singular}s`
  const word = count === 1 ? singular : plural
  return `${count} ${word}`
}
