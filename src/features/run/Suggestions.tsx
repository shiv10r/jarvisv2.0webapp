import styles from './Suggestions.module.css'

const CHIPS = ['List the files', 'What do the docs say about approvals', 'Read README.md']

/** The empty state: a warm question and three things to try. Each chip sends its text as a request. */
export function Suggestions({ onPick, disabled }: { onPick: (text: string) => void; disabled?: boolean }) {
  return (
    <div className={styles.wrap} data-role="suggestions">
      <h1 className={styles.headline}>What shall we work on?</h1>
      <div className={styles.chips}>
        {CHIPS.map((c) => (
          <button key={c} type="button" className={styles.chip} disabled={disabled} onClick={() => onPick(c)}>{c}</button>
        ))}
      </div>
    </div>
  )
}
