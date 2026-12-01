import type { ComponentType } from 'react'
import { ModePills } from './ModePills'
import type { Mode } from './modeStore'
import styles from './PhoneShell.module.css'

export type ShellOrientation = 'portrait' | 'landscape'

export type ShellSlotProps = {
  mode: Mode
  orientation: ShellOrientation
}

export type ShellSlots = {
  Orb: ComponentType<ShellSlotProps>
  Captions: ComponentType<ShellSlotProps>
  Chips: ComponentType<ShellSlotProps>
  HoldToTalk: ComponentType<ShellSlotProps>
  WorkDrawer: ComponentType<ShellSlotProps>
}

export type PhoneShellProps = {
  mode: Mode
  orientation: ShellOrientation
  allowedModes: string[]
  role?: string
  onSelect: (mode: Mode) => void
  onRequestUpgrade: (mode: Mode) => void
  slots: ShellSlots
}

export function PhoneShell({
  mode,
  orientation,
  allowedModes,
  role,
  onSelect,
  onRequestUpgrade,
  slots,
}: PhoneShellProps) {
  const slotProps = { mode, orientation }

  return (
    <section className={styles.phone} data-orientation={orientation}>
      <header className={styles.top}>
        <ModePills
          allowedModes={allowedModes}
          role={role}
          current={mode}
          onSelect={onSelect}
          onRequestUpgrade={onRequestUpgrade}
        />
      </header>
      <main className={styles.center} data-pane="orb">
        <slots.Orb {...slotProps} />
        <slots.Captions {...slotProps} />
      </main>
      <div className={styles.chips}>
        <slots.Chips {...slotProps} />
      </div>
      <footer className={styles.bottom}>
        <slots.HoldToTalk {...slotProps} />
      </footer>
      <aside className={styles.drawer} data-pane="drawer">
        <slots.WorkDrawer {...slotProps} />
      </aside>
    </section>
  )
}
