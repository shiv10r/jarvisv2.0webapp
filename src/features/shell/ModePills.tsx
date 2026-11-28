import styles from './ModePills.module.css'
import { isUpgrade, label, modePills, type Mode } from './modeStore'

export type ModePillsProps = {
  allowedModes: string[]
  role?: string
  current: Mode
  onSelect: (mode: Mode) => void
  /** Called instead of onSelect when the user picks a higher mode than the current one: the parent asks for a confirming tap. */
  onRequestUpgrade: (mode: Mode) => void
}

export function ModePills({ allowedModes, role, current, onSelect, onRequestUpgrade }: ModePillsProps) {
  return (
    <div className={styles.pills} role="group" aria-label="Mode">
      {modePills(allowedModes, role).map(({ mode, enabled, reason }) => (
        <button
          key={mode}
          type="button"
          data-mode={mode}
          className={styles.pill}
          aria-pressed={mode === current}
          aria-label={enabled ? label(mode) : reason}
          disabled={!enabled}
          onClick={() => (isUpgrade(current, mode) ? onRequestUpgrade(mode) : onSelect(mode))}
        >
          {label(mode)}
        </button>
      ))}
    </div>
  )
}
