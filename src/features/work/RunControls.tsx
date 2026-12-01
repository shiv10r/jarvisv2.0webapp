import { useRef, useState } from 'react'
import styles from './RunControls.module.css'

export type RunControlStatus = 'idle' | 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled' | string

export type UndoableStep = {
  id: string
  tier?: string
  snapshot?: string | boolean | null
}

export interface RunControlsProps {
  runId: string
  status: RunControlStatus
  steps: UndoableStep[]
  stop: (runId: string, reason: 'button') => Promise<unknown> | unknown
  undo: (stepId: string) => Promise<unknown> | unknown
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function lastT1Step(steps: UndoableStep[]): UndoableStep | null {
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    if ((steps[index].tier ?? '').toUpperCase() === 'T1') return steps[index]
  }
  return null
}

export function RunControls({ runId, status, steps, stop, undo }: RunControlsProps) {
  const inFlight = useRef<'stop' | 'undo' | null>(null)
  const [busy, setBusy] = useState<'stop' | 'undo' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const active = status === 'queued' || status === 'running'
  const lastT1 = lastT1Step(steps)
  const canUndo = Boolean(lastT1?.snapshot)

  async function run(kind: 'stop' | 'undo', action: () => Promise<unknown> | unknown): Promise<void> {
    if (inFlight.current) return
    inFlight.current = kind
    setBusy(kind)
    setError(null)
    try {
      await action()
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      inFlight.current = null
      setBusy(null)
    }
  }

  return (
    <div className={styles.root} data-role="run-controls">
      <button
        type="button"
        className={styles.stop}
        data-role="stop"
        disabled={!active || busy !== null}
        aria-busy={busy === 'stop'}
        onClick={() => {
          void run('stop', () => stop(runId, 'button'))
        }}
      >
        {busy === 'stop' ? 'Stopping…' : 'Stop'}
      </button>
      <button
        type="button"
        className={styles.undo}
        data-role="undo"
        disabled={!canUndo || busy !== null}
        aria-busy={busy === 'undo'}
        onClick={() => {
          if (!canUndo || !lastT1) return
          void run('undo', () => undo(lastT1.id))
        }}
      >
        {busy === 'undo' ? 'Undoing…' : 'Undo'}
      </button>
      {error ? (
        <p className={styles.error} role="alert" data-role="controls-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}
