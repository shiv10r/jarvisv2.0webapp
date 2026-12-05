import { planProgress, type PlanTaskView, type PlanView } from '../../lib/run/planState'
import styles from './PlanPanel.module.css'

function statusWord(task: PlanTaskView): string {
  switch (task.status) {
    case 'succeeded':
      return 'Done'
    case 'failed':
      return 'Failed'
    case 'cancelled':
      return 'Stopped'
    case 'running':
      if (task.phase === 'code') return 'Writing'
      if (task.phase === 'test') return 'Checking'
      if (task.phase === 'review') return 'Reviewing'
      return 'Working'
    default:
      return 'Waiting'
  }
}

/** Shows the build plan: its summary, how many steps are done and each step's plain status word. */
export function PlanPanel({ plan, onRetry }: { plan: PlanView; onRetry?: () => void }) {
  const { done, total } = planProgress(plan)
  const canRetry = plan.tasks.some((task) => task.status === 'failed' || task.status === 'cancelled')
  return (
    <section className={styles.panel} aria-label="Build plan">
      <p className={styles.summary}>{plan.summary}</p>
      <p className={styles.progress}>{done} of {total} steps done</p>
      <div className={styles.meter} aria-hidden="true"><span className={styles.fill} style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} /></div>
      <ol className={styles.tasks}>
        {plan.tasks.map((task) => (
          <li key={task.id} className={styles.task} data-status={task.status}>
            <span className={styles.title}>{task.title}</span>
            <span className={styles.status}>{statusWord(task)}</span>
            {task.status === 'failed' && task.note !== '' && <span className={styles.note}>{task.note}</span>}
          </li>
        ))}
      </ol>
      {onRetry && canRetry && <button type="button" className={styles.retry} onClick={onRetry}>Continue build</button>}
    </section>
  )
}
