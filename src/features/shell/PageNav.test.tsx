import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { PageNav, type Page } from './PageNav'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(page: Page, onChange = vi.fn()) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  act(() => createRoot(el).render(<PageNav page={page} onChange={onChange} />))
  const btn = (text: string) => Array.from(el.querySelectorAll('button')).find((b) => b.textContent === text) as HTMLButtonElement
  return { el, btn, onChange }
}

it('opens History or Settings from the talk screen', () => {
  const t = mount('talk')
  act(() => t.btn('History').click())
  act(() => t.btn('Settings').click())
  expect(t.onChange.mock.calls).toEqual([['history'], ['settings']])
})

it('the open page offers a way back and is marked current', () => {
  const t = mount('history')
  expect(t.btn('Back to talk').getAttribute('aria-current')).toBe('page')
  expect(t.btn('Settings').hasAttribute('aria-current')).toBe(false)
  act(() => t.btn('Back to talk').click())
  expect(t.onChange).toHaveBeenCalledWith('talk')
})
