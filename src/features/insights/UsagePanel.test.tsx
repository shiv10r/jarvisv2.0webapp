import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { UsagePanel } from './UsagePanel'
import type { Usage, UsageGroup } from './usageApi'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function group(name: string, over: Partial<UsageGroup> = {}): UsageGroup {
  return { name, calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, latencyP50Ms: 0, latencyP95Ms: 0, ...over }
}

function usage(total: UsageGroup, byRole: UsageGroup[] = [], byModel: UsageGroup[] = []): Usage {
  return { total, byRole, byModel, byRun: [] }
}

async function mount(load: () => Promise<Usage>) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  await act(async () => { createRoot(el).render(<UsagePanel baseUrl="http://api" load={load} />) })
  return el
}

it('shows the totals, both tables and formatted latency', async () => {
  const el = await mount(async () => usage(
    group('total', { calls: 3, inputTokens: 120, outputTokens: 80, costUsd: 0.1234, latencyP50Ms: 400, latencyP95Ms: 1500 }),
    [group('chat', { calls: 2 })],
    [group('m1', { calls: 1 })],
  ))
  const text = el.textContent ?? ''
  expect(text).toContain('3')
  expect(text).toContain('120')
  expect(text).toContain('80')
  expect(text).toContain('$0.1234')
  expect(text).toContain('0.4')
  expect(text).toContain('1.5')
  expect(text).toContain('By task')
  expect(text).toContain('By model')
  expect(text).toContain('chat')
  expect(text).toContain('m1')
  expect(text).not.toContain('Cost shows 0')
})

it('says no model calls yet when nothing ran', async () => {
  const el = await mount(async () => usage(group('total')))
  expect(el.textContent).toContain('No model calls yet.')
})

it('adds the zero cost note when the total cost is 0', async () => {
  const el = await mount(async () => usage(group('total', { calls: 1, costUsd: 0 })))
  expect(el.textContent).toContain('Cost shows 0 until prices are set.')
})

it('shows a failed load with role alert', async () => {
  const el = await mount(async () => { throw new Error('Sign in with your owner token to do this.') })
  expect(el.querySelector('[role="alert"]')?.textContent).toContain('Sign in')
})
