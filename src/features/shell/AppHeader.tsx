import type { ReactNode } from 'react'
import styles from './AppHeader.module.css'

export type AppHeaderProps = {
  resolvedTheme: 'dark' | 'light'
  onToggleTheme: () => void
  /** Starts a fresh conversation (clears the screen and the assistant's short-term memory). Hidden when not given. */
  onNewChat?: () => void
  /** The mode pills, shown in the bar next to the name. */
  nav?: ReactNode
  /** Quiet secondary controls (sign in), shown in the row under the bar. */
  children?: ReactNode
}

/** The top bar from the design: name, mode pills, and the theme switch as an icon button. New chat and sign in sit in a thin row below. */
export function AppHeader({ resolvedTheme, onToggleTheme, onNewChat, nav, children }: AppHeaderProps) {
  const next = resolvedTheme === 'dark' ? 'light' : 'dark'
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <strong className={styles.title}>Jarvis</strong>
        <div className={styles.nav}>{nav}</div>
        <button type="button" className={styles.icon} aria-label="Toggle theme" title={`Switch to ${next} theme`} onClick={onToggleTheme}>
          <span aria-hidden="true">{resolvedTheme === 'dark' ? '☀' : '◐'}</span>
          <span className={styles.visuallyHidden}>{next === 'light' ? 'Light' : 'Dark'}</span>
        </button>
      </div>
      {(onNewChat || children) && (
        <div className={styles.tools}>
          {onNewChat && <button type="button" className={styles.ghost} data-role="new-chat" onClick={onNewChat}>New chat</button>}
          {children}
        </div>
      )}
    </header>
  )
}
