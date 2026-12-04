import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { PlanPanel } from './PlanPanel'
import type { PlanTaskView, PlanView } from '../../lib/run/planState'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const task = (id: string, title: string, status: PlanTaskView['status'], phase: PlanTaskView['phase'] = '', note = ''): PlanTaskView => ({ id, title, status, phase, note })

function mount(plan: PlanView, onRetry?: () => void) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<PlanPanel plan={plan} onRetry={onRetry} />))
  return { el, unmount: () => { act(() => root.unmount()); el.remove() } }
}

describe('PlanPanel', () => {
  it('shows the summary, the counts and every task title', () => {
    const t = mount({ summary: 'Build a page', tasks: [task('s1', 'Write HTML', 'succeeded'), task('s2', 'Style it', 'waiting')] })
    expect(t.el.querySelector('section')?.getAttribute('aria-label')).toBe('Build plan')
    expect(t.el.textContent).toContain('Build a page')
    expect(t.el.textContent).toContain('1 of 2 steps done')
    expect(t.el.textContent).toContain('Write HTML')
    expect(t.el.textContent).toContain('Style it')
    t.unmount()
  })

  it('shows each status as a plain word', () => {
    const t = mount({
      summary: 's',
      tasks: [
        task('a', 'A', 'waiting'),
        task('b', 'B', 'running', 'code'),
        task('c', 'C', 'running', 'test'),
        task('d', 'D', 'running', 'review'),
        task('e', 'E', 'running', ''),
        task('f', 'F', 'succeeded'),
        task('g', 'G', 'failed'),
        task('h', 'H', 'cancelled'),
      ],
    })
    for (const word of ['Waiting', 'Writing', 'Checking', 'Reviewing', 'Working', 'Done', 'Failed', 'Stopped']) {
      expect(t.el.textContent).toContain(word)
    }
    t.unmount()
  })

  it('shows the note of a failed task', () => {
    const t = mount({ summary: 's', tasks: [task('g', 'G', 'failed', '', 'tests did not pass')] })
    expect(t.el.textContent).toContain('tests did not pass')
    t.unmount()
  })

  it('offers Continue build only when a task failed or stopped and a retry handler is given', () => {
    const retry = vi.fn()
    const healthy = mount({ summary: 's', tasks: [task('a', 'A', 'waiting')] }, retry)
    expect(healthy.el.textContent).not.toContain('Continue build')
    healthy.unmount()

    const noHandler = mount({ summary: 's', tasks: [task('g', 'G', 'failed')] })
    expect(noHandler.el.textContent).not.toContain('Continue build')
    noHandler.unmount()

    const stopped = mount({ summary: 's', tasks: [task('h', 'H', 'cancelled')] }, retry)
    expect(stopped.el.textContent).toContain('Continue build')
    stopped.unmount()
  })

  it('clicking Continue build calls onRetry', () => {
    const retry = vi.fn()
    const t = mount({ summary: 's', tasks: [task('g', 'G', 'failed', '', 'oops')] }, retry)
    const button = [...t.el.querySelectorAll('button')].find((b) => b.textContent === 'Continue build')!
    act(() => button.click())
    expect(retry).toHaveBeenCalledTimes(1)
    t.unmount()
  })
})
