import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DesktopShell } from './DesktopShell'
import { ProjectsRail, type ProjectsRailProps } from './ProjectsRail'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let active: { root: Root; host: HTMLDivElement } | null = null

type Props = ComponentProps<typeof DesktopShell>

function renderShell(overrides: Partial<Props> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  active = { root, host }
  const props: Props = {
    width: 1024,
    deviceKind: 'desktop',
    ownerModeAllowed: true,
    projects: [{ id: 'p1', title: 'Jarvis' }],
    onSelectProject: () => {},
    onStartCapture: () => {},
    onStop: () => {},
    conversation: <div>conversation</div>,
    workPanel: <div>work</div>,
    ...overrides,
  }
  act(() => root.render(<DesktopShell {...props} />))
  return host
}

afterEach(() => {
  if (!active) return
  const { root, host } = active
  act(() => root.unmount())
  host.remove()
  active = null
})

describe('DesktopShell', () => {
  it('renders three columns at width 1024', () => {
    const host = renderShell()
    expect(host.querySelector('[data-columns="3"]')).not.toBeNull()
    expect(host.querySelectorAll('[data-column]').length).toBe(3)
  })

  it('has no Owner entry on a phone device', () => {
    const host = renderShell({ deviceKind: 'phone', ownerModeAllowed: true })
    expect(host.querySelector('[data-mode="owner"]')).toBeNull()
  })

  it('starts capture on Space', () => {
    const onStartCapture = vi.fn()
    const host = renderShell({ onStartCapture })
    act(() => {
      const shell = host.querySelector('[data-columns]') as HTMLElement
      shell.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }))
    })
    expect(onStartCapture).toHaveBeenCalledTimes(1)
  })

  it('stops on Escape', () => {
    const onStop = vi.fn()
    const host = renderShell({ onStop })
    act(() => {
      const shell = host.querySelector('[data-columns]') as HTMLElement
      shell.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))
    })
    expect(onStop).toHaveBeenCalledTimes(1)
  })

  it('shows Owner entry on desktop when /me allows it', () => {
    const host = renderShell({ deviceKind: 'desktop', ownerModeAllowed: true })
    expect(host.querySelector('[data-mode="owner"]')).not.toBeNull()
  })
})

describe('ProjectsRail', () => {
  it('reports the selected project through the callback', () => {
    const onSelect = vi.fn()
    const projects: ProjectsRailProps['projects'] = [{ id: 'p1', title: 'Jarvis' }]
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    active = { root, host }
    act(() => root.render(<ProjectsRail projects={projects} onSelect={onSelect} />))
    const button = host.querySelector('[data-project="p1"]') as HTMLButtonElement
    act(() => button.click())
    expect(onSelect).toHaveBeenCalledWith('p1')
  })
})
