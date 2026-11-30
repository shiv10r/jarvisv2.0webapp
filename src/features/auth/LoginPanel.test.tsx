import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { LoginPanel } from './LoginPanel'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(token: string) {
  const onChange = vi.fn()
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<LoginPanel token={token} onChange={onChange} />))
  const q = (s: string) => el.querySelector<HTMLElement>(s)
  return { el, q, onChange, unmount: () => { act(() => root.unmount()); el.remove() } }
}
const typeInto = (input: HTMLInputElement, v: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, v)
  input.dispatchEvent(new Event('input', { bubbles: true }))
})

describe('LoginPanel', () => {
  it('starts as a button that says Sign in, or Signed in when a token exists', () => {
    const a = mount('')
    expect(a.q('[data-role="login-open"]')?.textContent).toBe('Sign in')
    a.unmount()
    const b = mount('t')
    expect(b.q('[data-role="login-open"]')?.textContent).toBe('Signed in')
    b.unmount()
  })

  it('saves the typed token trimmed, and the field is a password field', () => {
    const t = mount('')
    act(() => t.q('[data-role="login-open"]')!.click())
    const input = t.q('[data-role="token"]') as HTMLInputElement
    expect(input.type).toBe('password')
    typeInto(input, '  abc123  ')
    act(() => { t.q('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    expect(t.onChange).toHaveBeenCalledWith('abc123')
    expect(t.q('[data-role="token"]')).toBeNull()
    t.unmount()
  })

  it('stores the optional device secret, trimmed, in a password field', () => {
    localStorage.clear()
    const t = mount('')
    act(() => t.q('[data-role="login-open"]')!.click())
    const secret = t.q('[data-role="device-secret"]') as HTMLInputElement
    expect(secret.type).toBe('password')
    typeInto(t.q('[data-role="token"]') as HTMLInputElement, 'tok')
    typeInto(secret, '  dev-s3cret ')
    act(() => { t.q('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    expect(localStorage.getItem('jarvis.devicesecret')).toBe('dev-s3cret')
    expect(t.onChange).toHaveBeenCalledWith('tok')
    t.unmount()
    localStorage.clear()
  })

  it('does not show or keep the saved token in the page', () => {
    const t = mount('super-secret-token')
    act(() => t.q('[data-role="login-open"]')!.click())
    expect(t.el.innerHTML).not.toContain('super-secret-token')
    t.unmount()
  })

  it('sign out clears the token', () => {
    const t = mount('abc')
    act(() => t.q('[data-role="login-open"]')!.click())
    act(() => t.q('[data-role="login-clear"]')!.click())
    expect(t.onChange).toHaveBeenCalledWith('')
    t.unmount()
  })
})
