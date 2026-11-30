import type { ToolItem } from '../../lib/run/runState'
import { stepTitle } from '../../lib/work/stepTitles'
import styles from './Timeline.module.css'

export type TimelineProps = {
  tools: ToolItem[]
  /** The step waiting for the person's OK, if any (shown as an amber step at the end). */
  waitingFor?: { title: string; tier?: string } | null
}

type Mark = 'done' | 'running' | 'waiting' | 'failed'

const MARK_LABEL: Record<Mark, string> = { done: 'Done', running: 'Running', waiting: 'Waiting for your OK', failed: 'Did not finish' }

function markOf(t: ToolItem): Mark {
  if (t.phase === 'running') return 'running'
  if (t.phase === 'done') return 'done'
  return 'failed' // failed or denied
}

/**
 * What Jarvis is doing, step by step, as a card: a status mark, a plain title, a one-line mono detail, and the risk tier as a chip.
 * It is an ordered list so a screen reader walks the steps in order.
 */
export function Timeline({ tools, waitingFor }: TimelineProps) {
  if (tools.length === 0 && !waitingFor) return null
  return (
    <section className={styles.wrap} aria-label="Timeline">
      <h2 className={styles.eyebrow}>Timeline</h2>
      <ol className={styles.card} data-role="tools">
        {tools.map((t) => {
          const mark = markOf(t)
          return (
            <li key={t.callId} className={styles.row} data-phase={t.phase} aria-current={mark === 'running' ? 'step' : undefined}>
              <span className={styles.mark} data-mark={mark} role="img" aria-label={MARK_LABEL[mark]} />
              <span className={styles.body}>
                <span className={styles.title}>{stepTitle(t.tool)}</span>
                {t.summary || t.phase === 'denied' ? <span className={styles.detail}>{t.phase === 'denied' ? 'not allowed' : firstLine(t.summary)}</span> : <span className={styles.detail}>{t.tool}</span>}
              </span>
              {t.tier ? <span className={styles.tier}>{t.tier}</span> : null}
            </li>
          )
        })}
        {waitingFor ? (
          <li className={styles.row} data-phase="waiting" aria-current="step">
            <span className={styles.mark} data-mark="waiting" role="img" aria-label={MARK_LABEL.waiting} />
            <span className={styles.body}>
              <span className={styles.title}>{waitingFor.title}</span>
              <span className={styles.detail}>waiting for your OK</span>
            </span>
            {waitingFor.tier ? <span className={styles.tier}>{waitingFor.tier}</span> : null}
          </li>
        ) : null}
      </ol>
    </section>
  )
}

// A result can span several lines (a file list); the step shows it as one short line.
const firstLine = (s?: string): string => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim()
  return t.length > 90 ? t.slice(0, 90) + '...' : t
}
