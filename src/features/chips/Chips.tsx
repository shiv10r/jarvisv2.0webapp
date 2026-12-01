import styles from './Chips.module.css'
import { chipLabels, visibleChips, type ChipContext, type ChipId } from './chipRules'

export type ChipsProps = ChipContext & {
  onChip: (id: ChipId) => void
}

export function Chips({ mode, runState, hasBranch, hasT1Step, onChip }: ChipsProps) {
  const chips = visibleChips({ mode, runState, hasBranch, hasT1Step })
  if (chips.length === 0) return null

  return (
    <div className={styles.row} aria-label="Suggested actions">
      {chips.map((id) => (
        <button
          key={id}
          type="button"
          className={styles.chip}
          data-chip={id}
          onClick={() => onChip(id)}
        >
          {chipLabels[id]}
        </button>
      ))}
    </div>
  )
}
