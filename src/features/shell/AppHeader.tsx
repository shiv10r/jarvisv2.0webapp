import type { ReactNode } from 'react'
import styles from './AppHeader.module.css'

export type AppHeaderProps = {
  resolvedTheme: 'dark' | 'light'
  onToggleTheme: () => void
  children?: ReactNode
}

/** The top bar: product name, whatever the app puts in the middle (sign-in), and the theme switch. */
export function AppHeader({ resolvedTheme, onToggleTheme, children }: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <strong className={styles.title}>Jarvis</strong>
      {children}
      <button type="button" className={styles.toggle} aria-label="Toggle theme" onClick={onToggleTheme}>
        {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
      </button>
    </header>
  )
}
