import { describe, expect, it } from 'vitest'
import { planProgress, reducePlan, type PlanView } from './planState'

const proposed = {
  type: 'plan.proposed',
  data: { summary: 'Build a page', steps: [{ id: 's1', title: 'Write HTML' }, { id: 's2', title: 'Style it' }] },
}
const proposedPlan = (): PlanView => ({
  summary: 'Build a page',
  tasks: [
    { id: 's1', title: 'Write HTML', status: 'waiting', phase: '', note: '' },
    { id: 's2', title: 'Style it', status: 'waiting', phase: '', note: '' },
  ],
})

describe('reducePlan', () => {
  it('plan.proposed builds a fresh plan with every step waiting', () => {
    expect(reducePlan(null, proposed)).toEqual(proposedPlan())
  })

  it('plan.step.updated marks a step running with its phase', () => {
    const plan = reducePlan(proposedPlan(), { type: 'plan.step.updated', data: { stepId: 's1', status: 'running', phase: 'code' } })
    expect(plan?.tasks[0]).toMatchObject({ status: 'running', phase: 'code' })
  })

  it('plan.step.updated marks a step succeeded', () => {
    const plan = reducePlan(proposedPlan(), { type: 'plan.step.updated', data: { stepId: 's2', status: 'succeeded', phase: 'test' } })
    expect(plan?.tasks[1]).toMatchObject({ status: 'succeeded', phase: 'test' })
  })

  it('a status that is not known becomes running', () => {
    const plan = reducePlan(proposedPlan(), { type: 'plan.step.updated', data: { stepId: 's1', status: 'thinking' } })
    expect(plan?.tasks[0].status).toBe('running')
  })

  it('a failed update keeps its error as the note', () => {
    const plan = reducePlan(proposedPlan(), { type: 'plan.step.updated', data: { stepId: 's1', status: 'failed', error: 'tests did not pass' } })
    expect(plan?.tasks[0]).toMatchObject({ status: 'failed', note: 'tests did not pass' })
  })

  it('an update for an unknown step leaves the plan unchanged', () => {
    const before = proposedPlan()
    expect(reducePlan(before, { type: 'plan.step.updated', data: { stepId: 'nope', status: 'succeeded' } })).toBe(before)
  })

  it('an update with no plan leaves null unchanged', () => {
    expect(reducePlan(null, { type: 'plan.step.updated', data: { stepId: 's1', status: 'running' } })).toBeNull()
  })

  it('malformed proposed data changes nothing', () => {
    const before = proposedPlan()
    for (const data of [null, 'nope', { summary: 'x' }, { summary: 'x', steps: 'no' }, { summary: 'x', steps: [null] }]) {
      expect(reducePlan(before, { type: 'plan.proposed', data })).toBe(before)
    }
  })

  it('malformed update data changes nothing', () => {
    const before = proposedPlan()
    for (const data of [null, 42, { status: 'running' }, { stepId: 's1', status: 9 }]) {
      expect(reducePlan(before, { type: 'plan.step.updated', data })).toBe(before)
    }
  })

  it('an unknown event type returns the same plan', () => {
    const before = proposedPlan()
    expect(reducePlan(before, { type: 'run.status', data: {} })).toBe(before)
  })

  it('never mutates the input plan', () => {
    const before = proposedPlan()
    const snapshot = JSON.parse(JSON.stringify(before))
    reducePlan(before, { type: 'plan.step.updated', data: { stepId: 's1', status: 'succeeded', phase: 'code', note: 'done' } })
    expect(before).toEqual(snapshot)
  })
})

describe('planProgress', () => {
  it('counts succeeded tasks out of the total', () => {
    const plan = proposedPlan()
    expect(planProgress(plan)).toEqual({ done: 0, total: 2 })
    const one = reducePlan(plan, { type: 'plan.step.updated', data: { stepId: 's1', status: 'succeeded' } })!
    expect(planProgress(one)).toEqual({ done: 1, total: 2 })
  })
})

describe('server shapes', () => {
  it('reads an error object and treats "skipped" as stopped', () => {
    const start = reducePlan(null, { type: 'plan.proposed', data: { summary: 's', steps: [{ id: 'task_0', title: 'A' }] } })
    const failed = reducePlan(start, { type: 'plan.step.updated', data: { stepId: 'task_0', status: 'failed', error: { code: 'tool_failed', message: 'broke' } } })
    expect(failed!.tasks[0]).toMatchObject({ status: 'failed', note: 'broke' })
    const skipped = reducePlan(start, { type: 'plan.step.updated', data: { stepId: 'task_0', status: 'skipped', note: null, error: null } })
    expect(skipped!.tasks[0].status).toBe('cancelled')
  })
})
