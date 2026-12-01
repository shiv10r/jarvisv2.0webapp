export type ChipMode = 'ask' | 'plan' | 'do'
export type ChipRunState = 'idle' | 'running' | 'succeeded' | 'failed' | 'waiting_approval'
export type ChipId = 'run-tests' | 'show-diff' | 'undo' | 'push'

export type ChipContext = {
  mode: ChipMode
  runState: ChipRunState
  hasBranch: boolean
  hasT1Step: boolean
}

export const chipLabels: Record<ChipId, string> = {
  'run-tests': 'Run tests',
  'show-diff': 'Show diff',
  undo: 'Undo',
  push: 'Push',
}

export function visibleChips(context: ChipContext): ChipId[] {
  if (context.runState === 'waiting_approval') return []

  const chips: ChipId[] = ['show-diff']
  if (context.mode === 'ask') return chips

  chips.push('run-tests')
  if (context.hasT1Step) chips.push('undo')
  if (context.runState === 'succeeded' && context.hasBranch) chips.push('push')
  return chips
}
