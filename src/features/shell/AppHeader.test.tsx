import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { AppHeader } from './AppHeader'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(theme: 'dark' | 'light') {
  const onToggle = vi.fn()
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<AppHeader resolvedTheme={theme} onToggleTheme={onToggle}><span data-role="middle">mid</span></AppHeader>))
  return { el, onToggle, unmount: () => { act(() => root.unmount()); el.remove() } }
}

describe('AppHeader', () => {
  it('shows the name, the middle content and a switch that offers the other theme', () => {
    const dark = mount('dark')
    expect(dark.el.querySelector('strong')?.textContent).toBe('Jarvis')
    expect(dark.el.querySelector('[data-role="middle"]')?.textContent).toBe('mid')
    expect(dark.el.querySelector('button')?.textContent).toContain('Light')
    dark.unmount()
    const light = mount('light')
    expect(light.el.querySelector('button')?.textContent).toContain('Dark')
    light.unmount()
  })

  it('shows New chat only when it can start one, and clicking it asks for a new chat', () => {
    const none = mount('dark')
    expect(none.el.querySelector('[data-role="new-chat"]')).toBeNull()
    none.unmount()
    const onNew = vi.fn()
    const el = document.createElement('div')
    document.body.appendChild(el)
    const root = createRoot(el)
    act(() => root.render(<AppHeader resolvedTheme="dark" onToggleTheme={() => {}} onNewChat={onNew} />))
    act(() => el.querySelector<HTMLButtonElement>('[data-role="new-chat"]')!.click())
    expect(onNew).toHaveBeenCalledTimes(1)
    act(() => root.unmount())
    el.remove()
  })

  it('clicking the switch asks for a theme change', () => {
    const t = mount('dark')
    act(() => t.el.querySelector<HTMLButtonElement>('button[aria-label="Toggle theme"]')!.click())
    expect(t.onToggle).toHaveBeenCalledTimes(1)
    t.unmount()
  })
})
