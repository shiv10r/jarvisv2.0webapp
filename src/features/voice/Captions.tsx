import styles from './Captions.module.css'

export type CaptionsProps = { partial: string; final: string; lowConfidenceWords: string[] }

const strip = (w: string) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')

/** Live transcript: the partial text (muted) and the final text, with low-confidence action words marked data-low. Text only, never HTML. */
export function Captions({ partial, final, lowConfidenceWords }: CaptionsProps) {
  if (!partial && !final) return null
  const low = new Set(lowConfidenceWords.map(strip))
  // Split on whitespace but keep it, so the text reads back exactly as received.
  const tokens = final.split(/(\s+)/)
  return (
    <p className={styles.captions} aria-live="polite">
      {final && (
        <span data-role="final">
          {tokens.map((t, i) => (low.has(strip(t)) && strip(t) !== '' ? <mark key={i} data-low className={styles.low}>{t}</mark> : t))}
        </span>
      )}
      {partial && <span data-role="partial" className={styles.partial}>{final ? ' ' : ''}{partial}</span>}
    </p>
  )
}
