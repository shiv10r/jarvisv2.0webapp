import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Chips } from './Chips'
import type { ChipContext } from './chipRules'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let active: { root: Root; host: HTMLDivElement } | null = null

function renderChips(context: ChipContext, onChip: (id: string) => void = () => {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  active = { root, host }
  act(() => root.render(<Chips {...context} onChip={onChip} />))
  return host
}

afterEach(() => {
  if (!active) return
  const { root, host } = active
  act(() => root.unmount())
  host.remove()
  active = null
})

describe('Chips', () => {
  it('hides the push chip in ask mode', () => {
    const host = renderChips({ mode: 'ask', runState: 'succeeded', hasBranch: true, hasT1Step: true })
    expect(host.querySelector('[data-chip="push"]')).toBeNull()
  })

  it('shows no chips while waiting for approval', () => {
    const host = renderChips({ mode: 'do', runState: 'waiting_approval', hasBranch: true, hasT1Step: true })
    expect(host.querySelectorAll('button').length).toBe(0)
  })

  it('shows undo after a T1 step', () => {
    const host = renderChips({ mode: 'do', runState: 'idle', hasBranch: false, hasT1Step: true })
    expect(host.querySelector('[data-chip="undo"]')).not.toBeNull()
  })

  it('shows push only after a successful run with a branch', () => {
    const host = renderChips({ mode: 'do', runState: 'succeeded', hasBranch: true, hasT1Step: false })
    expect(host.querySelector('[data-chip="push"]')).not.toBeNull()
  })

  it('reports the clicked chip id through the callback', () => {
    const onChip = vi.fn()
    const host = renderChips({ mode: 'ask', runState: 'idle', hasBranch: false, hasT1Step: false }, onChip)
    const chip = host.querySelector('[data-chip="show-diff"]') as HTMLButtonElement
    act(() => chip.click())
    expect(onChip).toHaveBeenCalledWith('show-diff')
  })
})
