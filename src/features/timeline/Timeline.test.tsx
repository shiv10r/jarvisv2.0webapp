import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { Timeline } from './Timeline'
import type { ToolItem } from '../../lib/run/runState'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(tools: ToolItem[], waitingFor?: { title: string; tier?: string } | null) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<Timeline tools={tools} waitingFor={waitingFor} />))
  return { el, unmount: () => { act(() => root.unmount()); el.remove() } }
}

describe('Timeline', () => {
  it('renders nothing before there is a step', () => {
    const t = mount([])
    expect(t.el.innerHTML).toBe('')
    t.unmount()
  })

  it('shows each step with a plain title, a status mark, a one-line detail and its tier chip, in order', () => {
    const t = mount([
      { callId: 'a', tool: 'fs.list', tier: 'T0', phase: 'done', summary: 'docs/\nREADME.md\nsrc/' },
      { callId: 'b', tool: 'fs.read', tier: 'T0', phase: 'running' },
    ])
    const rows = [...t.el.querySelectorAll('li')]
    expect(rows.length).toBe(2)
    expect(rows[0].textContent).toContain('Listing the files')
    expect(rows[0].textContent).toContain('docs/ README.md src/') // several lines become one
    expect(rows[0].textContent).toContain('T0')
    expect(rows[0].querySelector('[data-mark="done"]')?.getAttribute('aria-label')).toBe('Done')
    expect(rows[1].querySelector('[data-mark="running"]')).not.toBeNull()
    expect(rows[1].getAttribute('aria-current')).toBe('step')
    expect(t.el.querySelector('ol')).not.toBeNull() // an ordered list for screen readers
    t.unmount()
  })

  it('a failed or denied step is marked, and a denial says it was not allowed', () => {
    const t = mount([
      { callId: 'a', tool: 'fs.read', phase: 'failed', summary: 'not_found' },
      { callId: 'b', tool: 'fs.write', phase: 'denied' },
    ])
    expect(t.el.querySelectorAll('[data-mark="failed"]').length).toBe(2)
    expect(t.el.textContent).toContain('not allowed')
    t.unmount()
  })

  it('a step waiting for the person is shown last in amber with its tier', () => {
    const t = mount([{ callId: 'a', tool: 'fs.list', tier: 'T0', phase: 'done' }], { title: 'Writing a file', tier: 'T2' })
    const rows = [...t.el.querySelectorAll('li')]
    expect(rows[rows.length - 1].textContent).toContain('Writing a file')
    expect(rows[rows.length - 1].textContent).toContain('T2')
    expect(rows[rows.length - 1].querySelector('[data-mark="waiting"]')).not.toBeNull()
    t.unmount()
  })

  it('a very long result is cut to one short line', () => {
    const t = mount([{ callId: 'a', tool: 'fs.read', phase: 'done', summary: 'x'.repeat(500) }])
    expect(t.el.textContent!.length).toBeLessThan(250)
    t.unmount()
  })
})
