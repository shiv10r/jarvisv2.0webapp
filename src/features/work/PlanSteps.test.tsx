import { afterEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { PlanSteps, type Plan, type Step } from './PlanSteps'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const plan: Plan = { id: 'pln_1', summary: 'Run tests and push the branch' }

function makeStep(id: string, title: string, status: Step['status'], tier: Step['tier'] = 'T1'): Step {
  return { id, title, status, tier }
}

let host: HTMLDivElement | undefined
let root: Root | undefined

function render(props: { plan: Plan | null; steps: Step[] }): HTMLDivElement {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => {
    root?.render(<PlanSteps {...props} />)
  })
  return host
}

function stepItem(container: HTMLElement, title: string): HTMLElement {
  const item = Array.from(container.querySelectorAll('li')).find((li) => li.textContent?.includes(title))
  if (!item) throw new Error(`missing step: ${title}`)
  return item
}

afterEach(() => {
  act(() => {
    root?.unmount()
  })
  host?.remove()
  host = undefined
  root = undefined
})

describe('PlanSteps', () => {
  it('marks a running step with aria-current="step"', () => {
    const view = render({ plan, steps: [makeStep('stp_1', 'Run the test suite', 'running')] })
    expect(view.querySelectorAll('[aria-current="step"]')).toHaveLength(1)
    const item = stepItem(view, 'Run the test suite')
    expect(item.getAttribute('aria-current')).toBe('step')
    expect(item.textContent).toContain('Running')
  })

  it('shows the tap_voice approval badge on a T2 step', () => {
    const step: Step = {
      id: 'stp_3',
      title: 'Push branch',
      status: 'pending',
      tier: 'T2',
      needsApproval: true,
      approvalKind: 'tap_voice',
    }
    const item = stepItem(render({ plan, steps: [step] }), 'Push branch')
    expect(item.textContent).toContain('T2')
    expect(item.textContent).toContain('tap_voice')
  })

  it('shows the Planning... skeleton when plan is null', () => {
    const view = render({ plan: null, steps: [makeStep('stp_1', 'Should not render', 'running')] })
    expect(view.querySelector('[role="status"]')?.textContent).toContain('Planning...')
    expect(view.querySelector('li')).toBeNull()
    expect(view.querySelector('[aria-current="step"]')).toBeNull()
  })

  it('renders a text label for pending, running, done, failed, skipped and undone steps', () => {
    const states = ['pending', 'running', 'done', 'failed', 'skipped', 'undone'] as const
    const view = render({
      plan,
      steps: states.map((status, index) => makeStep(`stp_${index + 1}`, `Step ${status}`, status)),
    })
    for (const label of ['Pending', 'Running', 'Done', 'Failed', 'Skipped', 'Undone']) {
      expect(view.textContent).toContain(label)
    }
    expect(view.querySelectorAll('[aria-current="step"]')).toHaveLength(1)
  })
})
