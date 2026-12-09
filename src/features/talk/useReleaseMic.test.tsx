import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { useReleaseMic } from './useReleaseMic'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function Probe({ away, stop }: { away: boolean; stop?: () => void }) {
  useReleaseMic(away, stop)
  return null
}

function mount(away: boolean, stop?: () => void) {
  const el = document.createElement('div')
  const root = createRoot(el)
  act(() => root.render(<Probe away={away} stop={stop} />))
  return {
    set: (next: boolean) => act(() => root.render(<Probe away={next} stop={stop} />)),
    unmount: () => act(() => root.unmount()),
  }
}

describe('useReleaseMic', () => {
  it('stops the microphone when the person leaves the talk page, and not before', () => {
    const stop = vi.fn()
    const m = mount(false, stop)
    expect(stop).not.toHaveBeenCalled()
    m.set(true)
    expect(stop).toHaveBeenCalledTimes(1)
    m.unmount()
  })

  it('stops it when the tab is hidden, and stops listening for that when unmounted', () => {
    const stop = vi.fn()
    const m = mount(false, stop)
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(stop).not.toHaveBeenCalled()
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(stop).toHaveBeenCalledTimes(1)
    m.unmount()
    document.dispatchEvent(new Event('visibilitychange'))
    expect(stop).toHaveBeenCalledTimes(1)
  })

  it('does nothing where the browser cannot listen', () => {
    const m = mount(true, undefined)
    document.dispatchEvent(new Event('visibilitychange'))
    m.unmount()
  })
})
