import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ShellLayout, type ShellSlots } from './ShellLayout'
import type { Mode } from './modeStore'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let active: { root: Root; host: HTMLDivElement } | null = null

const slots: ShellSlots = {
  Orb: ({ mode, orientation }) => <div data-slot="orb" data-mode={mode} data-orientation={orientation} />,
  Captions: ({ mode, orientation }) => <div data-slot="captions" data-mode={mode} data-orientation={orientation} />,
  Chips: ({ mode, orientation }) => <div data-slot="chips" data-mode={mode} data-orientation={orientation} />,
  HoldToTalk: ({ mode, orientation }) => <div data-slot="hold" data-mode={mode} data-orientation={orientation} />,
  WorkDrawer: ({ mode, orientation }) => <div data-slot="drawer" data-mode={mode} data-orientation={orientation} />,
}

function renderShell(width: number, height: number, mode: Mode = 'ask') {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  active = { root, host }
  act(() =>
    root.render(
      <ShellLayout
        width={width}
        height={height}
        mode={mode}
        allowedModes={['ask', 'code', 'build']}
        onSelect={() => {}}
        onRequestUpgrade={() => {}}
        slots={slots}
      />,
    ),
  )
  return host
}

afterEach(() => {
  if (!active) return
  const { root, host } = active
  act(() => root.unmount())
  host.remove()
  active = null
})

describe('ShellLayout', () => {
  it('renders a 360x800 phone in portrait', () => {
    const host = renderShell(360, 800)
    expect(host.querySelector('[data-orientation="portrait"]')).not.toBeNull()
    expect(host.querySelector('[data-viewport="360x800"]')).not.toBeNull()
  })

  it('places the orb before the drawer at 800x360', () => {
    const host = renderShell(800, 360)
    expect(host.querySelector('[data-orientation="landscape"]')).not.toBeNull()
    const orb = host.querySelector('[data-pane="orb"]') as HTMLElement
    const drawer = host.querySelector('[data-pane="drawer"]') as HTMLElement
    expect(orb.compareDocumentPosition(drawer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('passes typed mode and orientation props to every slot', () => {
    const host = renderShell(360, 800, 'code')
    for (const name of ['orb', 'captions', 'chips', 'hold', 'drawer']) {
      const slot = host.querySelector(`[data-slot="${name}"]`)
      expect(slot?.getAttribute('data-mode')).toBe('code')
      expect(slot?.getAttribute('data-orientation')).toBe('portrait')
    }
  })

  it('mounts mode pills at the top', () => {
    const host = renderShell(360, 800)
    const pills = host.querySelector('[aria-label="Mode"]') as HTMLElement
    expect(pills).not.toBeNull()
    expect(host.firstElementChild?.querySelector('[aria-label="Mode"]')).not.toBeNull()
  })

  it('uses the callback for mode selection', () => {
    const onSelect = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    active = { root, host }
    act(() =>
      root.render(
        <ShellLayout
          width={320}
          height={800}
          mode="ask"
          allowedModes={['ask']}
          onSelect={onSelect}
          onRequestUpgrade={() => {}}
          slots={slots}
        />,
      ),
    )
    const chip = host.querySelector('[data-mode="ask"]') as HTMLButtonElement
    expect(chip.disabled).toBe(false)
    act(() => chip.click())
    expect(onSelect).toHaveBeenCalledWith('ask')
  })
})
