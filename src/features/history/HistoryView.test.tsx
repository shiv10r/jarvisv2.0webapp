import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { HistoryView } from './HistoryView'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const runs = { items: [{ id: 'a', status: 'succeeded', title: 'List files', createdAt: '2026-11-30T10:00:00Z', endedAt: '2026-11-30T10:00:05Z' }], nextCursor: null }
const audit = { items: [{ id: 'x', at: '2026-11-30T10:00:01Z', kind: 'tool_call', tool: 'fs.list', tier: 'T0', decision: 'allow', summary: 's' }], nextCursor: null }

async function mount(list: () => Promise<unknown>, aud: () => Promise<unknown>) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  await act(async () => { root.render(<HistoryView baseUrl="http://api" list={list as never} audit={aud as never} now={() => new Date('2026-11-30T12:00:00Z')} />) })
  return { el, root }
}

it('shows runs grouped by day with status and duration, then the audit tab', async () => {
  const { el, root } = await mount(async () => runs, async () => audit)
  expect(el.textContent).toContain('Today · 1 run')
  expect(el.textContent).toContain('List files')
  expect(el.textContent).toContain('Done')
  expect(el.textContent).toContain('5s')
  await act(async () => { (el.querySelectorAll('[role="tab"]')[1] as HTMLElement).click() })
  expect(el.textContent).toContain('Allowed fs.list (T0)')
  act(() => root.unmount())
})

it('shows a clear message when loading fails and when there are no runs', async () => {
  const bad = await mount(vi.fn().mockRejectedValue(new Error('Sign in with your owner token to see this.')), async () => audit)
  expect(bad.el.querySelector('[role="alert"]')?.textContent).toContain('Sign in')
  const empty = await mount(async () => ({ items: [], nextCursor: null }), async () => ({ items: [], nextCursor: null }))
  expect(empty.el.textContent).toContain('No runs yet')
})

it('a require_approval row reads as asked and is found by the Asked filter', async () => {
  const rows = { items: [{ id: 'y', at: '2026-11-30T10:00:02Z', kind: 'tool_call', tool: 'fs.delete', tier: 'T2', decision: 'require_approval', summary: 's' }], nextCursor: null }
  const { el, root } = await mount(async () => runs, async () => rows)
  await act(async () => { (el.querySelectorAll('[role="tab"]')[1] as HTMLElement).click() })
  expect(el.textContent).toContain('Asked about fs.delete (T2)')
  const select = el.querySelector('select') as HTMLSelectElement
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, 'ask')
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(el.textContent).toContain('Asked about fs.delete (T2)')
  act(() => root.unmount())
})
