import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { Suggestions } from './Suggestions'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(disabled = false) {
  const onPick = vi.fn()
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<Suggestions onPick={onPick} disabled={disabled} />))
  return { el, onPick, unmount: () => { act(() => root.unmount()); el.remove() } }
}

describe('Suggestions', () => {
  it('asks the warm question and offers three chips; each sends its own text', () => {
    const t = mount()
    expect(t.el.querySelector('h1')?.textContent).toBe('What shall we work on?')
    const chips = [...t.el.querySelectorAll('button')]
    expect(chips.length).toBe(3)
    act(() => chips[1].click())
    expect(t.onPick).toHaveBeenCalledWith(chips[1].textContent)
    t.unmount()
  })

  it('chips are disabled while a request is being sent', () => {
    const t = mount(true)
    expect([...t.el.querySelectorAll('button')].every((b) => b.disabled)).toBe(true)
    t.unmount()
  })
})
