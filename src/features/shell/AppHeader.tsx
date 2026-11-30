import type { ReactNode } from 'react'
import styles from './AppHeader.module.css'

export type AppHeaderProps = {
  resolvedTheme: 'dark' | 'light'
  onToggleTheme: () => void
  /** Starts a fresh conversation (clears the screen and the assistant's short-term memory). Hidden when not given. */
  onNewChat?: () => void
  children?: ReactNode
}

/** The top bar: product name, whatever the app puts in the middle (sign-in), and the theme switch. */
export function AppHeader({ resolvedTheme, onToggleTheme, onNewChat, children }: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <strong className={styles.title}>Jarvis</strong>
      {children}
      <span className={styles.actions}>
        {onNewChat && <button type="button" className={styles.toggle} data-role="new-chat" onClick={onNewChat}>New chat</button>}
        <button type="button" className={styles.toggle} aria-label="Toggle theme" onClick={onToggleTheme}>
          {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </span>
    </header>
  )
}
