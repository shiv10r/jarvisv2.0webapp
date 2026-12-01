import { afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { RunControls, type RunControlsProps, type UndoableStep } from './RunControls'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let host: HTMLDivElement | undefined
let root: Root | undefined

function render(props: Partial<RunControlsProps> = {}) {
  const stop = props.stop ?? vi.fn(async () => undefined)
  const undo = props.undo ?? vi.fn(async () => undefined)
  const all = { runId: 'run_1', status: 'running', steps: [], ...props, stop, undo } as RunControlsProps
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => {
    root?.render(<RunControls {...all} />)
  })
  const button = (role: string) => host?.querySelector(`[data-role="${role}"]`) as HTMLButtonElement
  return { view: host, stop, undo, stopButton: () => button('stop'), undoButton: () => button('undo') }
}

afterEach(() => {
  act(() => {
    root?.unmount()
  })
  host?.remove()
  host = undefined
  root = undefined
})

describe('RunControls', () => {
  it('disables Stop after the run has succeeded', () => {
    const { stopButton } = render({ status: 'succeeded' })
    expect(stopButton().disabled).toBe(true)
  })

  it('stops an active run once with the button reason', async () => {
    const stop = vi.fn(async () => undefined)
    const { stopButton } = render({ status: 'running', stop })
    expect(stopButton().disabled).toBe(false)
    await act(async () => {
      stopButton().click()
    })
    expect(stop).toHaveBeenCalledTimes(1)
    expect(stop).toHaveBeenCalledWith('run_1', 'button')
  })

  it('sends one stop call when Stop is clicked twice', async () => {
    let resolveStop: () => void = () => undefined
    const stop = vi.fn(() => new Promise<void>((resolve) => {
      resolveStop = resolve
    }))
    const { stopButton } = render({ status: 'running', stop })
    act(() => {
      stopButton().click()
    })
    act(() => {
      stopButton().click()
    })
    expect(stop).toHaveBeenCalledTimes(1)
    await act(async () => {
      resolveStop()
    })
  })

  it('disables Undo when the last T1 step has no snapshot', () => {
    const steps: UndoableStep[] = [
      { id: 'stp_1', tier: 'T1' },
      { id: 'stp_2', tier: 'T2', snapshot: 'snap-2' },
    ]
    const { undoButton } = render({ steps })
    expect(undoButton().disabled).toBe(true)
  })

  it('undoes the last T1 step with a snapshot and shows the server error', async () => {
    const steps: UndoableStep[] = [
      { id: 'stp_1', tier: 'T1', snapshot: 'snap-1' },
      { id: 'stp_2', tier: 'T0' },
    ]
    const undo = vi.fn(async () => {
      throw new Error('undo failed')
    })
    const { undoButton, view } = render({ steps, undo })
    expect(undoButton().disabled).toBe(false)
    await act(async () => {
      undoButton().click()
    })
    expect(undo).toHaveBeenCalledWith('stp_1')
    expect(view.querySelector('[data-role="controls-error"]')?.textContent).toContain('undo failed')
  })
})
