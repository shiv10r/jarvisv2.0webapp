import type { Approval } from '../../lib/run/runState'
import { approvalSentence, previewLines } from '../../lib/work/stepTitles'
import styles from './ApprovalCard.module.css'

export type ApprovalCardProps = {
  approval: Approval
  onApprove: () => void
  onDeny: () => void
  /** Talking is available, so the card may say what can be said. */
  canSpeak?: boolean
}

/**
 * "Needs your OK": the amber card. It says in plain first person what Jarvis wants to do and shows the exact change in a mono box
 * (a write shows the file and the new lines), so the person sees the change before approving. Approve is the one primary action.
 */
export function ApprovalCard({ approval, onApprove, onDeny, canSpeak }: ApprovalCardProps) {
  const lines = previewLines(approval.tool, approval.args)
  return (
    <section className={styles.card} data-role="approval" role="group" tabIndex={-1} aria-label="Approval needed">
      <p className={styles.eyebrow}>Needs your OK</p>
      <p className={styles.sentence}>{approvalSentence(approval.tool, approval.args)}</p>
      {lines.length > 0 && (
        <pre className={styles.code} data-role="approval-args" aria-label="What will change">
          {lines.map((l, i) => (
            <span key={i} className={styles.line} data-kind={l.kind}>{l.kind === 'add' ? '+ ' : ''}{l.text}{'\n'}</span>
          ))}
        </pre>
      )}
      {canSpeak && <p className={styles.hint}>{approval.kind === 'tap_voice' ? 'Or say "confirm" or "cancel".' : 'Or say "cancel". Approving needs a tap.'}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.approve} data-role="approve" onClick={onApprove}>Approve</button>
        <button type="button" className={styles.deny} data-role="deny" onClick={onDeny}>Deny</button>
      </div>
    </section>
  )
}
