import type { KeyboardEvent, ReactNode } from 'react'
import styles from './DesktopShell.module.css'
import { ProjectsRail, type Project } from './ProjectsRail'

export type DeviceKind = 'phone' | 'tablet' | 'laptop' | 'desktop'

export type DesktopShellProps = {
  width: number
  deviceKind: DeviceKind
  ownerModeAllowed: boolean
  projects: Project[]
  onSelectProject: (id: string) => void
  onStartCapture: () => void
  onStop: () => void
  conversation: ReactNode
  workPanel: ReactNode
}

export function DesktopShell({
  width,
  deviceKind,
  ownerModeAllowed,
  projects,
  onSelectProject,
  onStartCapture,
  onStop,
  conversation,
  workPanel,
}: DesktopShellProps) {
  const columns = width >= 768 ? 3 : 2
  const showOwner = ownerModeAllowed && deviceKind !== 'phone'

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault()
      onStartCapture()
      return
    }
    if (event.key === 'Escape') {
      onStop()
    }
  }

  return (
    <div
      className={styles.shell}
      data-columns={columns}
      data-width={width}
      data-device={deviceKind}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <header className={styles.header}>
        <span className={styles.brand}>Jarvis</span>
        {showOwner ? (
          <button type="button" className={styles.owner} data-mode="owner">
            Owner
          </button>
        ) : null}
      </header>
      <div className={styles.columns}>
        <section className={styles.projects} data-column="projects">
          <ProjectsRail projects={projects} onSelect={onSelectProject} />
        </section>
        <section className={styles.conversation} data-column="conversation">
          {conversation}
        </section>
        <section className={styles.work} data-column="work">
          {workPanel}
        </section>
      </div>
    </div>
  )
}
