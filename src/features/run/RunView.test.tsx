import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { RunView, type RunViewProps } from './RunView'
import type { RunEvent } from '../../lib/run/runState'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// A fake server: records calls and lets the test push events as if they came over the live connection.
function setup(extra: Partial<RunViewProps> = {}) {
  let push: (e: RunEvent) => void = () => {}
  const hub = { joinRun: vi.fn(async () => {}), decide: vi.fn(async () => true), stop: vi.fn(async () => {}), close: vi.fn(async () => {}) }
  const connect = vi.fn(async (_url: string, onEvent: (e: RunEvent) => void) => { push = onEvent; return hub })
  const create = vi.fn(async () => 'run_1')
  const speak = vi.fn()
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<RunView baseUrl="http://api" createRun={create} connect={connect} speak={speak} {...extra} />))
  const q = (sel: string) => el.querySelector<HTMLElement>(sel)
  const send = async (text: string) => {
    const input = q('input[name="prompt"]') as HTMLInputElement
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => { q('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
  }
  const emit = (e: RunEvent) => act(() => push(e))
  return { el, q, send, emit, hub, connect, create, speak, unmount: () => { act(() => root.unmount()); el.remove() } }
}
const ev = (seq: number, type: string, data: Record<string, unknown> = {}): RunEvent => ({ seq, type, data })

describe('RunView', () => {
  it('sends the text, joins the run, and shows tools and the final answer', async () => {
    const t = setup()
    await t.send('list the files')
    expect(t.create).toHaveBeenCalledWith('http://api', 'list the files')
    expect(t.hub.joinRun).toHaveBeenCalledWith('run_1')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    t.emit(ev(2, 'tool.call', { callId: 'c1', phase: 'started', tool: 'fs.list', tier: 'T0' }))
    t.emit(ev(3, 'tool.call', { callId: 'c1', phase: 'finished', tool: 'fs.list', ok: true, resultSummary: 'README.md' }))
    expect(t.q('[data-role="tools"]')?.textContent).toContain('Listing the files')
    t.emit(ev(4, 'reply.final', { markdown: 'Found **README.md**', spoken: 'Found README.md' }))
    t.emit(ev(5, 'run.status', { status: 'succeeded' }))
    expect(t.q('[data-role="answer"] strong')?.textContent).toBe('README.md')
    expect(t.speak).toHaveBeenCalledWith('Found README.md')
    t.unmount()
  })

  it('shows an approval card and sends the decision with the nonce', async () => {
    const t = setup()
    await t.send('run it')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    t.emit(ev(2, 'approval.requested', { approvalId: 'apr_1', nonce: 'n1', title: 'Allow shell.run?', spoken: 'Allow it?' }))
    expect(t.q('[data-role="approval"]')?.textContent).toContain('Needs your OK')
    await act(async () => { t.q('[data-role="approve"]')!.click() })
    expect(t.hub.decide).toHaveBeenCalledWith('run_1', 'apr_1', 'n1', 'approve', undefined)
    t.unmount()
  })

  it('the approval card shows the path and content being approved, as plain text', async () => {
    const t = setup()
    await t.send('write')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    t.emit(ev(2, 'approval.requested', { approvalId: 'a', nonce: 'n', title: 'Allow fs.write?', spoken: 's', preview: { tool: 'fs.write', args: '{"path":"notes.txt","content":"<img src=x onerror=alert(1)>"}' } }))
    const shown = t.q('[data-role="approval-args"]')
    expect(shown?.textContent).toContain('notes.txt')
    expect(shown?.textContent).toContain('<img src=x')
    expect(t.q('[data-role="approval"] img')).toBeNull()
    t.unmount()
  })

  it('deny sends deny, and Stop is only offered while running', async () => {
    const t = setup()
    expect(t.q('[data-role="stop"]')).toBeNull()
    await t.send('x')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    t.emit(ev(2, 'approval.requested', { approvalId: 'apr_2', nonce: 'n2', title: 't', spoken: 's' }))
    await act(async () => { t.q('[data-role="deny"]')!.click() })
    expect(t.hub.decide).toHaveBeenCalledWith('run_1', 'apr_2', 'n2', 'deny', undefined)
    await act(async () => { t.q('[data-role="stop"]')!.click() })
    expect(t.hub.stop).toHaveBeenCalledWith('run_1')
    t.emit(ev(3, 'run.status', { status: 'cancelled' }))
    expect(t.q('[data-role="stop"]')).toBeNull()
    t.unmount()
  })

  it('shows a readable message when the API cannot be reached', async () => {
    const t = setup()
    t.create.mockRejectedValueOnce(new Error("Can't reach Jarvis at http://api. Is the API running?"))
    await t.send('hello')
    expect(t.q('[data-role="problem"]')?.textContent).toMatch(/Can't reach Jarvis/)
    t.unmount()
  })

  it('does not send an empty prompt', async () => {
    const t = setup()
    await t.send('   ')
    expect(t.create).not.toHaveBeenCalled()
    t.unmount()
  })

  it('model text is shown as text, never as HTML', async () => {
    const t = setup()
    await t.send('x')
    t.emit(ev(1, 'reply.final', { markdown: '<img src=x onerror=alert(1)>', spoken: '' }))
    expect(t.q('[data-role="answer"] img')).toBeNull()
    t.unmount()
  })

  it('a spoken request while a run is going is refused with a message and starts no second run', async () => {
    const listen = vi.fn(async () => 'list the files')
    const t = setup({ listen })
    await t.send('first')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    await act(async () => { t.q('[data-role="mic"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })) })
    expect(listen).toHaveBeenCalled() // it listens (a spoken stop, confirm or cancel still works) but a new request is refused
    expect(t.create).toHaveBeenCalledTimes(1)
    expect(t.q('[data-role="problem"]')?.textContent).toContain('still working')
    t.unmount()
  })

  it('a spoken request starts a run when nothing is running, and the orb says what it is doing', async () => {
    const listen = vi.fn(async () => 'list the files')
    const t = setup({ listen })
    await act(async () => { t.q('[data-role="mic"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })) })
    expect(t.create).toHaveBeenCalledWith('http://api', 'list the files')
    expect(t.q('[data-role="heard"]')?.textContent).toContain('list the files')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    expect(t.el.querySelector('[role="status"]')?.textContent).not.toMatch(/listening|speaking/i)
    t.unmount()
  })

  it('when approval is needed the card itself gets the focus, not the Approve button', async () => {
    const t = setup()
    await t.send('run it')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    t.emit(ev(2, 'approval.requested', { approvalId: 'apr_1', nonce: 'n1', title: 'Allow shell.run?', spoken: 'Allow it?' }))
    expect(document.activeElement).toBe(t.q('[data-role="approval"]'))
    expect(document.activeElement).not.toBe(t.q('[data-role="approve"]'))
    t.unmount()
  })


  it('a PIN typed for one approval is not carried over to the next approval', async () => {
    const t = setup()
    await t.send('delete it')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    t.emit(ev(2, 'approval.requested', { approvalId: 'apr_1', nonce: 'n1', kind: 'pin', title: 'Allow?', spoken: 's' }))
    const pin = t.q('[data-role="pin"]') as HTMLInputElement
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(pin, '1234')
      pin.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect((t.q('[data-role="pin"]') as HTMLInputElement).value).toBe('1234')
    t.emit(ev(3, 'approval.requested', { approvalId: 'apr_2', nonce: 'n2', kind: 'pin', title: 'Allow something else?', spoken: 's' }))
    expect((t.q('[data-role="pin"]') as HTMLInputElement).value).toBe('')
    t.unmount()
  })

  const approvalWith = async (kind: string, said: string, decideImpl?: () => Promise<boolean>) => {
    const listen = vi.fn(async () => said)
    const t = setup({ listen })
    if (decideImpl) t.hub.decide.mockImplementation(decideImpl)
    await t.send('write it')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    t.emit(ev(2, 'approval.requested', { approvalId: 'apr_1', nonce: 'n1', kind, title: 'Allow fs.write?', spoken: 's' }))
    await act(async () => { t.q('[data-role="mic"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })) })
    return t
  }

  it('saying "confirm" approves a tap_voice approval', async () => {
    const t = await approvalWith('tap_voice', 'confirm')
    expect(t.hub.decide).toHaveBeenCalledWith('run_1', 'apr_1', 'n1', 'approve')
    t.unmount()
  })

  it('saying "confirm" never approves a tap or pin approval, and says so', async () => {
    for (const kind of ['tap', 'pin', 'tap_count', 'pin_second_device']) {
      const t = await approvalWith(kind, 'confirm')
      expect(t.hub.decide).not.toHaveBeenCalled()
      expect(t.q('[data-role="problem"]')?.textContent).toContain('needs a tap')
      t.unmount()
    }
  })

  it('saying "cancel" denies any approval, and "stop" stops the run', async () => {
    const c = await approvalWith('pin', 'cancel')
    expect(c.hub.decide).toHaveBeenCalledWith('run_1', 'apr_1', 'n1', 'deny')
    c.unmount()
    const s = await approvalWith('tap', 'stop')
    expect(s.hub.stop).toHaveBeenCalledWith('run_1')
    s.unmount()
  })

  it('a command word with nothing to act on is never sent to the model as a request', async () => {
    for (const said of ['confirm', 'cancel', 'stop', 'undo']) {
      const t = setup({ listen: vi.fn(async () => said) })
      await act(async () => { t.q('[data-role="mic"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })) })
      expect(t.create, said).not.toHaveBeenCalled()
      expect(t.q('[data-role="problem"]'), said).not.toBeNull()
      t.unmount()
    }
  })

  it('"confirm" does not approve an approval that appeared while the person was speaking', async () => {
    let finish: (s: string) => void = () => {}
    const listen = vi.fn(() => new Promise<string>((r) => { finish = r }))
    const t = setup({ listen })
    await t.send('write it')
    t.emit(ev(1, 'run.status', { status: 'running' }))
    await act(async () => { t.q('[data-role="mic"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })) }) // pressed with no approval showing
    t.emit(ev(2, 'approval.requested', { approvalId: 'apr_9', nonce: 'n9', kind: 'tap_voice', title: 'Allow fs.write?', spoken: 's' }))
    await act(async () => { finish('confirm') })
    expect(t.hub.decide).not.toHaveBeenCalled()
    expect(t.q('[data-role="problem"]')?.textContent).toContain('new approval')
    t.unmount()
  })

  it('a decision that is refused or fails is reported', async () => {
    const t = await approvalWith('tap_voice', 'confirm', async () => false)
    expect(t.q('[data-role="problem"]')?.textContent).toContain('could not approve')
    t.unmount()
  })
})
