import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { VoiceOrb, type OrbState } from './VoiceOrb'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(props: Parameters<typeof VoiceOrb>[0]) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<VoiceOrb {...props} />))
  return { el, unmount: () => { act(() => root.unmount()); el.remove() } }
}

describe('VoiceOrb', () => {
  it('shows the label from the design for every state, in a live region', () => {
    const labels: Record<OrbState, string> = { idle: 'Tap to talk', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking', needs_confirm: 'Waiting for your OK', blocked: 'I cannot do that' }
    for (const [state, label] of Object.entries(labels) as [OrbState, string][]) {
      const t = mount({ state })
      const status = t.el.querySelector('[role="status"]')
      expect(status?.textContent).toBe(label)
      expect(status?.getAttribute('aria-live')).toBe('polite')
      expect(t.el.querySelector('[data-role="orb"]')?.getAttribute('data-state')).toBe(state)
      t.unmount()
    }
  })

  it('draws seven bars and hides the picture from screen readers (the label carries the state)', () => {
    const t = mount({ state: 'listening' })
    expect(t.el.querySelectorAll('[data-role="orb"] > span:last-child > span').length).toBe(7)
    expect(t.el.querySelector('[data-role="orb"]')?.getAttribute('aria-hidden')).toBe('true')
    t.unmount()
  })

  it('a label override replaces the default text, and the size sets the circle', () => {
    const t = mount({ state: 'thinking', label: 'Reading a file', size: 96 })
    expect(t.el.querySelector('[role="status"]')?.textContent).toBe('Reading a file')
    expect((t.el.querySelector('[data-role="orb"]') as HTMLElement).style.width).toBe('96px')
    t.unmount()
  })

  it('a level outside 0 to 1 is clamped and never produces a negative bar', () => {
    const t = mount({ state: 'speaking', level: 5 })
    const heights = [...t.el.querySelectorAll<HTMLElement>('[data-role="orb"] > span:last-child > span')].map((b) => parseInt(b.style.getPropertyValue('--h')))
    expect(heights.every((h) => h > 0 && h <= 56)).toBe(true)
    t.unmount()
    const low = mount({ state: 'speaking', level: -3 })
    expect([...low.el.querySelectorAll<HTMLElement>('[data-role="orb"] > span:last-child > span')].every((b) => parseInt(b.style.getPropertyValue('--h')) > 0)).toBe(true)
    low.unmount()
  })
})
