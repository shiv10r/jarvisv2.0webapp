import styles from './VoiceOrb.module.css'

export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'needs_confirm' | 'blocked'

export type VoiceOrbProps = {
  state: OrbState
  /** Microphone or output level, 0 to 1. Without it the bars use their own gentle motion. */
  level?: number
  /** Pixel size of the circle (176 by default, 96 on a small landscape screen). */
  size?: number
  /** Overrides the default label under the orb. */
  label?: string
}

const LABELS: Record<OrbState, string> = {
  idle: 'Tap to talk',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  needs_confirm: 'Waiting for your OK',
  blocked: 'I cannot do that',
}

const BARS = [0.45, 0.7, 0.9, 1, 0.9, 0.7, 0.45]

/**
 * The one signature element: a circle with seven bars. Colour carries the state (pink = listening, accent = thinking or speaking,
 * amber = waiting for the person, red = blocked). The label sits under it in a live region so a screen reader hears every change.
 * With reduced motion the bars are static and the ring shows the state.
 */
export function VoiceOrb({ state, level, size = 176, label }: VoiceOrbProps) {
  const lit = level === undefined ? undefined : Math.max(0, Math.min(1, level))
  return (
    <div className={styles.wrap}>
      <div className={styles.orb} data-role="orb" data-state={state} style={{ width: size, height: size }} aria-hidden="true">
        <span className={styles.halo} />
        <span className={styles.bars}>
          {BARS.map((h, i) => (
            <span key={i} className={styles.bar} style={{ ['--h' as string]: `${Math.round((lit === undefined ? h : Math.max(0.15, h * lit)) * 56)}px`, ['--i' as string]: i }} />
          ))}
        </span>
      </div>
      <p className={styles.label} role="status" aria-live="polite" data-state={state}>
        <span className={styles.dot} aria-hidden="true" />
        {label ?? LABELS[state]}
      </p>
    </div>
  )
}
