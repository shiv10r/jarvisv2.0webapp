// Turns a build plan and its update events into what the plan panel shows. Pure: never changes its input, never throws.

export type TaskStatus = 'waiting' | 'running' | 'succeeded' | 'failed' | 'cancelled'
export type PlanTaskView = { id: string; title: string; status: TaskStatus; phase: 'code' | 'test' | 'review' | ''; note: string }
export type PlanView = { summary: string; tasks: PlanTaskView[] }

const STATUSES: TaskStatus[] = ['waiting', 'running', 'succeeded', 'failed', 'cancelled']
const PHASES: Array<PlanTaskView['phase']> = ['code', 'test', 'review']

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function asPhase(v: unknown): PlanTaskView['phase'] | undefined {
  if (v === undefined || v === null) return ''
  return typeof v === 'string' && PHASES.includes(v as PlanTaskView['phase']) ? (v as PlanTaskView['phase']) : undefined
}

/** Missing is fine (''), a string is itself, anything else is malformed (null). */
function optionalText(v: unknown): string | null {
  if (v === undefined || v === null) return ''
  return typeof v === 'string' ? v : null
}

function proposed(data: unknown): PlanView | null {
  if (!isObject(data)) return null
  const summary = str(data.summary)
  const steps = data.steps
  if (summary === undefined || !Array.isArray(steps)) return null
  const tasks: PlanTaskView[] = []
  for (const step of steps) {
    if (!isObject(step)) return null
    const id = str(step.id)
    const title = str(step.title)
    if (id === undefined || title === undefined) return null
    tasks.push({ id, title, status: 'waiting', phase: '', note: '' })
  }
  return { summary, tasks }
}

function updated(plan: PlanView | null, data: unknown): PlanView | null {
  if (plan === null || !isObject(data)) return plan
  const stepId = str(data.stepId)
  const status = str(data.status)
  const phase = asPhase(data.phase)
  const note = optionalText(data.note)
  const error = optionalText(isObject(data.error) ? data.error.message : data.error)
  if (stepId === undefined || status === undefined || phase === undefined || note === null || error === null) return plan
  const index = plan.tasks.findIndex((task) => task.id === stepId)
  if (index < 0) return plan
  const wanted = status === 'skipped' ? 'cancelled' : status // the server calls a stopped task "skipped"
  const nextStatus: TaskStatus = STATUSES.includes(wanted as TaskStatus) ? (wanted as TaskStatus) : 'running'
  const tasks = plan.tasks.map((task, i) =>
    i === index ? { ...task, status: nextStatus, phase, note: note || error } : task,
  )
  return { ...plan, tasks }
}

export function reducePlan(plan: PlanView | null, event: { type: string; data: unknown }): PlanView | null {
  if (event.type === 'plan.proposed') return proposed(event.data) ?? plan
  if (event.type === 'plan.step.updated') return updated(plan, event.data)
  return plan
}

export function planProgress(plan: PlanView): { done: number; total: number } {
  return { done: plan.tasks.filter((task) => task.status === 'succeeded').length, total: plan.tasks.length }
}
