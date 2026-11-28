export type Mode = 'ask' | 'code' | 'build' | 'owner' | 'demo'
export const MODE_ORDER: Mode[] = ['ask', 'code', 'build', 'owner']

export type Pill = { mode: Mode; enabled: boolean; reason: string }

/** Pills in fixed order. A mode that /me did not list is disabled with a reason; the demo role sees only the demo mode. */
export function modePills(allowedModes: string[], role?: string): Pill[] {
  if (role === 'demo') return [{ mode: 'demo', enabled: true, reason: '' }]
  const allowed = new Set(allowedModes)
  return MODE_ORDER.map((mode) => ({
    mode,
    enabled: allowed.has(mode),
    reason: allowed.has(mode) ? '' : `${label(mode)} mode is not available on this device`,
  }))
}

/** The first allowed mode in order; ask when nothing is listed. */
export function defaultMode(allowedModes: string[], role?: string): Mode {
  if (role === 'demo') return 'demo'
  return MODE_ORDER.find((m) => allowedModes.includes(m)) ?? 'ask'
}

/** Higher than the current mode needs a deliberate tap (the caller shows the confirmation); equal or lower can change directly. */
export function isUpgrade(current: Mode, next: Mode): boolean {
  return MODE_ORDER.indexOf(next) > MODE_ORDER.indexOf(current)
}

export const label = (m: Mode) => m.charAt(0).toUpperCase() + m.slice(1)
