import styles from './RunModes.module.css'

export type RunMode = 'ask' | 'build'

/** Ask answers and does small things; Build plans the work and checks each step. */
export function ModeSwitch({ mode, onChange, disabled }: { mode: RunMode; onChange: (m: RunMode) => void; disabled?: boolean }) {
  return (
    <div className={styles.switch} role="group" aria-label="Mode">
      {(['ask', 'build'] as const).map((m) => (
        <button key={m} type="button" className={styles.option} aria-pressed={mode === m} disabled={disabled} onClick={() => onChange(m)}>
          {m === 'ask' ? 'Ask' : 'Build'}
        </button>
      ))}
    </div>
  )
}

export function UndoButton({ onUndo, disabled }: { onUndo: () => void; disabled?: boolean }) {
  return <button type="button" className={styles.undo} onClick={onUndo} disabled={disabled}>Undo last file change</button>
}
