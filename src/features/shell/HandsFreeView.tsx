import { VoiceOrb, type OrbState } from '../../design/VoiceOrb'
import styles from './HandsFreeView.module.css'

export interface HandsFreeViewProps {
  state: OrbState
  caption: string
  needsScreen: boolean
  onExit: () => void
}

export function HandsFreeView({ state, caption, needsScreen, onExit }: HandsFreeViewProps) {
  return (
    <div className={styles.root} data-role="hands-free">
      <VoiceOrb state={state} size={240} />
      <p className={`${styles.caption} ${styles.ellipsis}`} data-role="caption" data-truncate="ellipsis" title={caption}>
        {caption}
      </p>
      {needsScreen ? (
        <p className={styles.banner} role="status" data-role="needs-screen">
          Needs a screen
        </p>
      ) : null}
      <button type="button" className={styles.exit} data-role="exit" onClick={onExit}>
        Exit
      </button>
    </div>
  )
}
