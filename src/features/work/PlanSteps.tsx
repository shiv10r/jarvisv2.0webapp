import styles from './PlanSteps.module.css'

export type StepStatus = 'pending' | 'running' | 'done' | 'succeeded' | 'failed' | 'skipped' | 'undone' | 'waiting_approval'
export type StepTier = 'T0' | 'T1' | 'T2' | 'T3'

export interface Step {
  id: string
  title: string
  status?: StepStatus
  tier?: StepTier
  tool?: string
  needsApproval?: boolean
  approvalKind?: string
  kind?: string
  approval?: { kind?: string }
}

export interface Plan {
  id?: string
  summary?: string
  title?: string
}

export interface PlanStepsProps {
  plan: Plan | null
  steps: Step[]
}

const STATUS_LABELS: Record<StepStatus, string> = {
  pending: 'Pending',
  running: 'Running',
  done: 'Done',
  succeeded: 'Done',
  failed: 'Failed',
  skipped: 'Skipped',
  undone: 'Undone',
  waiting_approval: 'Waiting approval',
}

const STATUS_ICONS: Record<StepStatus, string> = {
  pending: '○',
  running: '◐',
  done: '✓',
  succeeded: '✓',
  failed: '✕',
  skipped: '—',
  undone: '↺',
  waiting_approval: '!',
}

const TIERS: readonly StepTier[] = ['T0', 'T1', 'T2', 'T3']

function normalizeStatus(value: Step['status']): StepStatus {
  if (value && Object.prototype.hasOwnProperty.call(STATUS_LABELS, value)) return value
  return 'pending'
}

function normalizeTier(value: Step['tier']): StepTier {
  const tier = typeof value === 'string' ? value.toUpperCase() : ''
  return TIERS.includes(tier as StepTier) ? tier as StepTier : 'T1'
}

function approvalLabel(step: Step, tier: StepTier): string | null {
  if (tier !== 'T2') return null
  return step.approvalKind || step.kind || step.approval?.kind || 'tap_voice'
}

function toneClass(status: StepStatus): string {
  if (status === 'succeeded') return styles.done
  if (status === 'waiting_approval') return styles.running
  return styles[status]
}

function StepRow({ step }: { step: Step }) {
  const status = normalizeStatus(step.status)
  const tier = normalizeTier(step.tier)
  const badge = approvalLabel(step, tier)
  return (
    <li className={`${styles.item} ${toneClass(status)}`} aria-current={status === 'running' ? 'step' : undefined}>
      <span className={styles.marker} aria-hidden="true">
        {STATUS_ICONS[status]}
      </span>
      <span className={styles.body}>
        <span className={styles.title}>{step.title}</span>
        <span className={styles.meta}>
          <span className={styles.status}>{STATUS_LABELS[status]}</span>
          <span className={styles.tier}>{tier}</span>
          {step.tool ? <span className={styles.tool}>{step.tool}</span> : null}
          {badge ? <span className={styles.badge}>{badge}</span> : null}
        </span>
      </span>
    </li>
  )
}

export function PlanSteps({ plan, steps }: PlanStepsProps) {
  if (!plan) {
    return (
      <section className={styles.root} aria-label="Plan steps">
        <div className={styles.skeleton} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <span>Planning...</span>
        </div>
      </section>
    )
  }

  return (
    <section className={styles.root} aria-label="Plan steps">
      {plan.summary || plan.title ? <h2 className={styles.summary}>{plan.summary || plan.title}</h2> : null}
      <ol className={styles.list}>
        {steps.map((step, index) => (
          <StepRow key={step.id || `step-${index}`} step={step} />
        ))}
      </ol>
    </section>
  )
}
