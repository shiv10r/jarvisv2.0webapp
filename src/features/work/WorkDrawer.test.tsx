import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { ComponentProps } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { WorkDrawer } from './WorkDrawer'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let active: { root: Root; host: HTMLDivElement } | null = null

type Props = ComponentProps<typeof WorkDrawer>

function renderDrawer(overrides: Partial<Props> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  active = { root, host }
  const props: Props = {
    runId: 'run-1',
    events: [
      { id: 'e1', kind: 'terminal', text: 'ok' },
      { id: 'e2', kind: 'changes', text: 'M src/a.ts' },
      { id: 'e3', kind: 'plan', text: 'step 1' },
      { id: 'e4', kind: 'sources', text: 'README.md' },
    ],
    visible: true,
    ...overrides,
  }
  act(() => root.render(<WorkDrawer {...props} />))
  return host
}

afterEach(() => {
  if (!active) return
  const { root, host } = active
  act(() => root.unmount())
  host.remove()
  active = null
})

describe('WorkDrawer', () => {
  it('changes panel when a tab is selected', () => {
    const host = renderDrawer()
    expect(host.querySelector('[data-panel="terminal"]')).not.toBeNull()
    const tab = host.querySelector('[data-tab="changes"]') as HTMLButtonElement
    act(() => tab.click())
    expect(host.querySelector('[data-panel="changes"]')).not.toBeNull()
    expect(host.querySelector('[data-panel="terminal"]')).toBeNull()
  })

  it('expands from peek to full with the keyboard', () => {
    const host = renderDrawer()
    const handle = host.querySelector('[data-drag-handle]') as HTMLElement
    expect(handle.getAttribute('aria-expanded')).toBe('false')
    act(() => {
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    })
    expect(handle.getAttribute('aria-expanded')).toBe('true')
    expect(host.querySelector('[data-snap="full"]')).not.toBeNull()
  })

  it('shows empty state text when there are no events', () => {
    const host = renderDrawer({ events: [] })
    expect(host.textContent).toContain('No events yet')
  })

  it('renders nothing when not visible', () => {
    const host = renderDrawer({ visible: false })
    expect(host.querySelector('[data-work-drawer]')).toBeNull()
  })

  it('mounts only the active panel', () => {
    const host = renderDrawer()
    expect(host.querySelectorAll('[data-panel]').length).toBe(1)
  })

  it('exposes the run id', () => {
    const host = renderDrawer()
    expect(host.querySelector('[data-run-id="run-1"]')).not.toBeNull()
  })
})
