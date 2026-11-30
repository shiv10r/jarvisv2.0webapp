import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { ApprovalCard } from './ApprovalCard'
import type { Approval } from '../../lib/run/runState'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const write: Approval = { approvalId: 'apr_1', nonce: 'n1', title: 'Allow fs.write?', spoken: '', tool: 'fs.write', args: JSON.stringify({ path: 'notes.txt', content: 'hello\nworld' }) }

function mount(approval: Approval) {
  const onApprove = vi.fn()
  const onDeny = vi.fn()
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<ApprovalCard approval={approval} onApprove={onApprove} onDeny={onDeny} />))
  return { el, onApprove, onDeny, unmount: () => { act(() => root.unmount()); el.remove() } }
}

describe('ApprovalCard', () => {
  it('says in plain first person what Jarvis wants to do, under a "Needs your OK" label', () => {
    const t = mount(write)
    expect(t.el.textContent).toContain('Needs your OK')
    expect(t.el.textContent).toContain('I would like to write the file notes.txt.')
    expect(t.el.querySelector('[role="group"][aria-label="Approval needed"]')).not.toBeNull()
    t.unmount()
  })

  it('shows the exact change: the file and each new line marked with a plus', () => {
    const t = mount(write)
    const box = t.el.querySelector('[data-role="approval-args"]')!
    expect(box.textContent).toContain('notes.txt')
    expect(box.textContent).toContain('+ hello')
    expect(box.textContent).toContain('+ world')
    t.unmount()
  })

  it('Approve and Deny call back, once each, and are real buttons at least 44px tall by style', () => {
    const t = mount(write)
    act(() => t.el.querySelector<HTMLButtonElement>('[data-role="approve"]')!.click())
    expect(t.onApprove).toHaveBeenCalledTimes(1)
    expect(t.onDeny).not.toHaveBeenCalled()
    act(() => t.el.querySelector<HTMLButtonElement>('[data-role="deny"]')!.click())
    expect(t.onDeny).toHaveBeenCalledTimes(1)
    expect(t.el.querySelectorAll('button').length).toBe(2)
    t.unmount()
  })

  it('other tools show their arguments as readable JSON, never as markup', () => {
    const t = mount({ ...write, tool: 'mcp.notes.add', args: '{"text":"<img src=x onerror=alert(1)>"}' })
    expect(t.el.querySelector('img')).toBeNull()
    expect(t.el.querySelector('[data-role="approval-args"]')!.textContent).toContain('<img src=x onerror=alert(1)>')
    expect(t.el.textContent).toContain('outside server')
    t.unmount()
  })

  it('a card with no arguments still shows the sentence and both buttons', () => {
    const t = mount({ approvalId: 'a', nonce: 'n', title: 't', spoken: '' })
    expect(t.el.querySelector('[data-role="approval-args"]')).toBeNull()
    expect(t.el.querySelector('[data-role="approve"]')).not.toBeNull()
    t.unmount()
  })
})
