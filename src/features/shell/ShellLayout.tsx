import styles from './PhoneShell.module.css'
import { PhoneShell, type PhoneShellProps, type ShellOrientation } from './PhoneShell'

export type ShellLayoutProps = Omit<PhoneShellProps, 'orientation'> & {
  orientation?: ShellOrientation
  width?: number
  height?: number
}

export function ShellLayout({ orientation, width = 360, height = 800, ...props }: ShellLayoutProps) {
  const resolved = orientation ?? (height > width && width <= 440 ? 'portrait' : 'landscape')

  return (
    <div className={styles.phone} data-viewport={`${width}x${height}`} data-orientation={resolved}>
      <PhoneShell {...props} orientation={resolved} />
    </div>
  )
}
