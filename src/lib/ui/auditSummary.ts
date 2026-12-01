export function auditSummary(e: { tool?: string; decision?: string; tier?: string }): string {
  if (e === null || typeof e !== 'object') return 'Recorded an action'

  const tool = readProperty(e, 'tool')
  const decision = readProperty(e, 'decision')
  const tier = readProperty(e, 'tier')
  const cleanTool = typeof tool === 'string' ? clipTool(tool) : ''
  const name = cleanTool.length > 0 ? cleanTool : 'an action'
  const suffix = typeof tier === 'string' && tier.length > 0 ? ` (${tier})` : ''

  if (decision === 'allow') return `Allowed ${name}${suffix}`
  if (decision === 'deny') return `Blocked ${name}${suffix}`
  if (decision === 'ask' || decision === 'require_approval') return `Asked about ${name}${suffix}`
  return `Recorded ${name}${suffix}`
}

function readProperty(e: object, key: string): unknown {
  try {
    return (e as Record<string, unknown>)[key]
  } catch {
    return undefined
  }
}

function clipTool(value: string): string {
  const cleaned = value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '')
  return Array.from(cleaned).slice(0, 40).join('')
}
