import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { NeedsOkBanner } from './NeedsOkBanner'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(show: boolean, onGo = vi.fn()) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  act(() => createRoot(el).render(<NeedsOkBanner show={show} onGo={onGo} />))
  return { el, onGo }
}

it('shows nothing when no approval is waiting', () => {
  expect(mount(false).el.querySelector('[data-role="needs-ok"]')).toBeNull()
})

it('announces the wait and takes the person back when tapped', () => {
  const t = mount(true)
  expect(t.el.querySelector('[role="alert"]')?.textContent).toContain('needs your OK')
  act(() => (t.el.querySelector('button') as HTMLButtonElement).click())
  expect(t.onGo).toHaveBeenCalledTimes(1)
})
