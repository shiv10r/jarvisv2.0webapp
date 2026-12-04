// Everything one run shows: the base run state, the build plan and which file changes can still be undone. Pure.
import { initialRunState, reduceRun, type RunEvent, type RunState } from './runState.ts'
import { reducePlan, type PlanView } from './planState.ts'

export type ViewState = { run: RunState; plan: PlanView | null; undo: string[] }
export type ViewAction = { kind: 'reset' } | { kind: 'event'; event: RunEvent }

export const initialViewState: ViewState = { run: initialRunState, plan: null, undo: [] }

function nextUndo(undo: string[], event: RunEvent): string[] {
  if (event.type !== 'plan.step.updated') return undo
  const d = (event.data ?? {}) as { stepId?: unknown; status?: unknown; snapshot?: { kind?: unknown } | null }
  if (typeof d.stepId !== 'string' || d.snapshot?.kind !== 'files') return undo
  const others = undo.filter((id) => id !== d.stepId)
  return d.status === 'succeeded' ? [...others, d.stepId] : others
}

export function reduceView(state: ViewState, action: ViewAction): ViewState {
  if (action.kind === 'reset') return initialViewState
  const run = reduceRun(state.run, action.event)
  if (run === state.run) return state // a replayed event changes nothing
  return { run, plan: reducePlan(state.plan, action.event), undo: nextUndo(state.undo, action.event) }
}
