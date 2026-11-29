import { createElement, act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTheme } from './useTheme'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// A controllable prefers-color-scheme: the test can flip it and fire the change event.
function fakeMedia(initialDark: boolean) {
  const listeners = new Set<() => void>()
  const mq = {
    matches: initialDark,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    set(dark: boolean) { mq.matches = dark; listeners.forEach((l) => l()) },
  }
  window.matchMedia = vi.fn(() => mq) as unknown as typeof window.matchMedia
  return mq
}

let api: ReturnType<typeof useTheme>
function mount() {
  const el = document.createElement('div')
  const root = createRoot(el)
  const Probe = () => { api = useTheme(); return null }
  act(() => root.render(createElement(Probe)))
  return root
}

describe('useTheme', () => {
  beforeEach(() => { localStorage.clear(); delete document.documentElement.dataset.theme })
  afterEach(() => { vi.restoreAllMocks() })

  it('defaults to system and resolves from matchMedia', () => {
    fakeMedia(true)
    const root = mount()
    expect(api.choice).toBe('system')
    expect(api.resolved).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    act(() => root.unmount())
  })

  it('setting dark sets the root attribute and stores the choice', () => {
    fakeMedia(false)
    const root = mount()
    expect(document.documentElement.dataset.theme).toBe('light')
    act(() => api.setChoice('dark'))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('jarvis.theme')).toBe('dark')
    act(() => root.unmount())
  })

  it('still works when storage throws', () => {
    fakeMedia(false)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    const root = mount()
    expect(api.choice).toBe('system')
    act(() => api.setChoice('dark'))
    expect(document.documentElement.dataset.theme).toBe('dark')
    act(() => root.unmount())
  })

  it('follows a system change while in system mode, but not after an override', () => {
    const mq = fakeMedia(false)
    const root = mount()
    expect(document.documentElement.dataset.theme).toBe('light')
    act(() => mq.set(true))
    expect(document.documentElement.dataset.theme).toBe('dark')
    act(() => api.setChoice('light'))
    act(() => mq.set(true))
    expect(document.documentElement.dataset.theme).toBe('light')
    act(() => root.unmount())
  })

  it('only ever writes light or dark to the root attribute and ignores a bad stored value', () => {
    fakeMedia(true)
    localStorage.setItem('jarvis.theme', 'purple')
    const root = mount()
    expect(api.choice).toBe('system')
    expect(['light', 'dark']).toContain(document.documentElement.dataset.theme)
    act(() => root.unmount())
  })
})
