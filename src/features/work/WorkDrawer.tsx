import { useRef, useState, type KeyboardEvent } from 'react'
import styles from './WorkDrawer.module.css'

export type WorkTabId = 'terminal' | 'changes' | 'plan' | 'sources'
export type SnapPoint = 'peek' | 'half' | 'full'

export type WorkEvent = {
  id?: string
  kind?: string
  text?: string
  title?: string
  status?: string
}

export type WorkDrawerProps = {
  runId: string
  events: WorkEvent[]
  visible: boolean
}

const TABS: { id: WorkTabId; label: string }[] = [
  { id: 'terminal', label: 'Terminal' },
  { id: 'changes', label: 'Changes' },
  { id: 'plan', label: 'Plan' },
  { id: 'sources', label: 'Sources' },
]

const SNAP_ORDER: SnapPoint[] = ['peek', 'half', 'full']

function nextSnap(snap: SnapPoint, delta: number): SnapPoint {
  const index = SNAP_ORDER.indexOf(snap)
  return SNAP_ORDER[Math.max(0, Math.min(SNAP_ORDER.length - 1, index + delta))]
}

export function WorkDrawer({ runId, events, visible }: WorkDrawerProps) {
  const [tab, setTab] = useState<WorkTabId>('terminal')
  const [snap, setSnap] = useState<SnapPoint>('peek')
  const rootRef = useRef<HTMLDivElement>(null)

  if (!visible) return null

  function handleHandleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setSnap((current) => nextSnap(current, 1))
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSnap((current) => nextSnap(current, -1))
    }
  }

  function handleRootKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (snap !== 'full' || event.key !== 'Tab') return
    const focusable = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [],
    )
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const panelEvents = events.filter((event) => !event.kind || event.kind === tab)

  return (
    <section
      ref={rootRef}
      className={styles.drawer}
      data-work-drawer=""
      data-run-id={runId}
      data-snap={snap}
      onKeyDown={handleRootKeyDown}
    >
      <button
        type="button"
        className={styles.handle}
        data-drag-handle=""
        aria-label="Expand work drawer"
        aria-expanded={snap === 'full'}
        onClick={() => setSnap((current) => nextSnap(current, 1))}
        onKeyDown={handleHandleKeyDown}
      >
        <span className={styles.grip} aria-hidden="true" />
      </button>
      <div className={styles.tabs} role="tablist" aria-label="Work panels">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.tab}
            role="tab"
            data-tab={item.id}
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className={styles.panel} role="tabpanel" data-panel={tab}>
        {events.length === 0 ? (
          <p className={styles.empty}>No events yet</p>
        ) : (
          <ul className={styles.events}>
            {panelEvents.map((event, index) => (
              <li key={event.id || `${tab}-${index}`} className={styles.event}>
                {event.title || event.text || event.status || 'Event'}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
