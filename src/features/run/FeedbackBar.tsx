import { useState } from 'react'
import type { Rating } from '../../lib/api/feedback'
import styles from './FeedbackBar.module.css'

export type FeedbackBarProps = {
  /** Saves the answer. Throws an Error with a plain message when it cannot. */
  send: (rating: Rating, note: string) => Promise<void>
}

type Phase = 'ask' | 'note' | 'sending' | 'sent' | 'error'

/**
 * After an answer: "Did that work?" Good is one tap. Bad opens a short box for what went wrong, because that sentence is the most useful training data.
 * Mount it with a key that changes per run so every run starts fresh.
 */
export function FeedbackBar({ send }: FeedbackBarProps) {
  const [phase, setPhase] = useState<Phase>('ask')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const submit = async (rating: Rating, text: string) => {
    setPhase('sending')
    try { await send(rating, text); setPhase('sent') }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save that.'); setPhase('error') }
  }

  if (phase === 'sent') return <p role="status" className={styles.done} data-role="feedback-done">Thanks, saved. Jarvis will learn from this.</p>
  return (
    <section className={styles.bar} aria-label="Did that work?" data-role="feedback">
      <p className={styles.question}>Did that work?</p>
      {phase === 'note' ? (
        <div className={styles.noteRow}>
          <label className={styles.label}>What went wrong? (optional)
            <textarea className={styles.note} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} data-role="feedback-note" />
          </label>
          <button type="button" className={styles.primary} onClick={() => void submit('bad', note)} data-role="feedback-send">Send</button>
        </div>
      ) : (
        <div className={styles.buttons}>
          <button type="button" className={styles.choice} disabled={phase === 'sending'} onClick={() => void submit('good', '')} data-role="feedback-good">It worked</button>
          <button type="button" className={styles.choice} disabled={phase === 'sending'} onClick={() => setPhase('note')} data-role="feedback-bad">It didn't work</button>
        </div>
      )}
      {phase === 'error' && <p role="alert" className={styles.error}>{error}</p>}
    </section>
  )
}
