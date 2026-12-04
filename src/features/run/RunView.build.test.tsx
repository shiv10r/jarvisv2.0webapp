import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { RunView, type RunViewProps } from './RunView'
import type { RunEvent } from '../../lib/run/runState'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function setup(extra: Partial<RunViewProps> = {}) {
  let push: (e: RunEvent) => void = () => {}
  const hub = { joinRun: vi.fn(async () => {}), decide: vi.fn(async () => true), stop: vi.fn(async () => {}), close: vi.fn(async () => {}) }
  const connect = vi.fn(async (_url: string, onEvent: (e: RunEvent) => void) => { push = onEvent; return hub })
  const create = vi.fn(async () => 'run_1')
  const retry = vi.fn(async () => 'run_2')
  const undo = vi.fn(async () => null as string | null)
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<RunView baseUrl="http://api" createRun={create} connect={connect} retryRun={retry} undoStep={undo} {...extra} />))
  const button = (name: string) => [...el.querySelectorAll('button')].find((b) => b.textContent === name)
  const click = async (name: string) => { await act(async () => { button(name)!.click() }) }
  const send = async (text: string) => {
    const input = el.querySelector('input[name="prompt"]') as HTMLInputElement
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => { el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
  }
  const emit = (seq: number, type: string, data: Record<string, unknown>) => act(() => push({ seq, type, data }))
  return { el, button, click, send, emit, create, retry, undo, hub, unmount: () => { act(() => root.unmount()); el.remove() } }
}
const plan = { summary: 'A tiny site', steps: [{ id: 'task_0', title: 'Home page' }] }

describe('RunView build mode', () => {
  it('asks by default and sends "build" only after the person picks Build', async () => {
    const t = setup()
    await t.send('hello')
    expect(t.create).toHaveBeenLastCalledWith('http://api', 'hello')
    t.emit(1, 'run.status', { status: 'succeeded' })
    await t.click('Build')
    expect(t.button('Build')!.getAttribute('aria-pressed')).toBe('true')
    await t.send('make a site')
    expect(t.create).toHaveBeenLastCalledWith('http://api', 'make a site', undefined, 'build')
    t.unmount()
  })

  it('shows the plan and its progress, and continues a failed build in a new run', async () => {
    const t = setup()
    await t.send('make a site')
    t.emit(1, 'plan.proposed', plan)
    t.emit(2, 'plan.step.updated', { stepId: 'task_0', status: 'failed', phase: 'review', note: 'no heading', error: { code: 'tool_failed', message: 'no heading' }, snapshot: null })
    t.emit(3, 'run.status', { status: 'failed' })
    const panel = t.el.querySelector('[aria-label="Build plan"]')!
    expect(panel.textContent).toContain('0 of 1 steps done')
    expect(panel.textContent).toContain('no heading')
    await t.click('Continue build')
    expect(t.retry).toHaveBeenCalledWith('http://api', 'run_1')
    expect(t.hub.joinRun).toHaveBeenLastCalledWith('run_2')
    t.unmount()
  })

  it('offers undo for the newest file change once the run has ended', async () => {
    const t = setup()
    await t.send('make a page')
    t.emit(1, 'plan.step.updated', { stepId: 'stp_a', status: 'succeeded', snapshot: { kind: 'files', ref: 's1' } })
    t.emit(2, 'plan.step.updated', { stepId: 'stp_b', status: 'succeeded', snapshot: { kind: 'files', ref: 's2' } })
    expect(t.button('Undo last file change')).toBeUndefined()
    t.emit(3, 'run.status', { status: 'succeeded' })
    await t.click('Undo last file change')
    expect(t.undo).toHaveBeenCalledWith('http://api', 'run_1', 'stp_b')
    t.emit(4, 'plan.step.updated', { stepId: 'stp_b', status: 'undone', snapshot: { kind: 'files', ref: 's2' } })
    await t.click('Undo last file change')
    expect(t.undo).toHaveBeenLastCalledWith('http://api', 'run_1', 'stp_a')
    t.unmount()
  })

  it('shows the reason the server gave when a run fails, and a stopped task as stopped', async () => {
    const t = setup()
    await t.send('make a site')
    t.emit(1, 'plan.proposed', plan)
    t.emit(2, 'plan.step.updated', { stepId: 'task_0', status: 'skipped', phase: 'code', note: 'stopped', error: null, snapshot: null })
    t.emit(3, 'error', { code: 'review_rejected', message: 'The reviewer found: no heading text', retryable: true })
    t.emit(4, 'run.status', { status: 'failed' })
    expect(t.el.querySelector('[aria-label="Build plan"]')?.textContent).toContain('Stopped')
    expect(t.el.querySelector('[role="alert"]')?.textContent).toContain('no heading text')
    t.unmount()
  })

  it('says why when an undo is refused', async () => {
    const t = setup({ undoStep: async () => 'The file changed after Jarvis wrote it.' })
    await t.send('make a page')
    t.emit(1, 'plan.step.updated', { stepId: 'stp_a', status: 'succeeded', snapshot: { kind: 'files', ref: 's1' } })
    t.emit(2, 'run.status', { status: 'succeeded' })
    await t.click('Undo last file change')
    expect(t.el.querySelector('[role="alert"]')?.textContent).toContain('The file changed')
    t.unmount()
  })
})
