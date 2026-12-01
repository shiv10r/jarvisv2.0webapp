import { useState } from 'react'
import type { ApprovalProof } from '../../lib/realtime/hubClient'
import type { Approval } from '../../lib/run/runState'
import { approvalSentence, previewLines } from '../../lib/work/stepTitles'
import styles from './ApprovalCard.module.css'

export type ApprovalCardProps = {
  approval: Approval
  /** Called with the proof the approval kind asks for: nothing for a tap, a PIN, or the typed count. */
  onApprove: (proof: ApprovalProof | undefined, forApprovalId: string) => void
  onDeny: () => void
  /** Talking is available, so the card may say what can be said. */
  canSpeak?: boolean
}

/**
 * "Needs your OK": the amber card. It says in plain first person what Jarvis wants to do and shows the exact change in a mono box
 * (a write shows the file and the new lines), so the person sees the change before approving. Approve is the one primary action.
 */
export function ApprovalCard({ approval, onApprove, onDeny, canSpeak }: ApprovalCardProps) {
  const lines = previewLines(approval.tool, approval.plan ?? approval.args) // a test run shows its real plan; the signed arguments stay in `args`
  const needsPin = approval.kind === 'pin' || approval.kind === 'pin_second_device'
  const needsCount = approval.kind === 'tap_count'
  const [secret, setSecret] = useState('')
  const [count, setCount] = useState('')
  const ready = needsPin ? secret.length >= 4 : needsCount ? count.length >= 1 : true
  const approve = () => {
    if (!ready) return
    if (needsPin) {
      const pin = secret
      setSecret('') // cleared at once: the PIN is never kept
      onApprove({ method: 'pin', pin }, approval.approvalId)
    } else if (needsCount) onApprove({ method: 'tap', spokenCount: Number(count) }, approval.approvalId)
    else onApprove(undefined, approval.approvalId)
  }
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
      {canSpeak && <p className={styles.hint}>{approval.kind === 'tap_voice' ? 'Or say "confirm" or "cancel".' : needsPin ? 'Or say "cancel". Approving needs your PIN.' : needsCount ? 'Or say "cancel". Approving needs the number and a tap.' : 'Or say "cancel". Approving needs a tap.'}</p>}
      {needsPin && (
        <label className={styles.field}>Owner PIN
          <input type="password" inputMode="numeric" autoComplete="off" data-role="pin" value={secret} onChange={(e) => setSecret(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))} />
        </label>
      )}
      {needsCount && (
        <label className={styles.field}>How many items will change? Type the number.
          <input type="text" inputMode="numeric" autoComplete="off" data-role="count" value={count} onChange={(e) => setCount(e.target.value.replace(/[^0-9]/g, '').slice(0, 9))} />
        </label>
      )}
      <div className={styles.actions}>
        <button type="button" className={styles.approve} data-role="approve" disabled={!ready} onClick={approve}>Approve</button>
        <button type="button" className={styles.deny} data-role="deny" onClick={onDeny}>Deny</button>
      </div>
    </section>
  )
}
