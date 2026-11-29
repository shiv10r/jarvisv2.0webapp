import { useEffect, useState } from 'react'
import styles from './WakeBanner.module.css'
import { wakeBackend } from '../../lib/api/backendWake'

type Wake = typeof wakeBackend

export type WakeBannerProps = {
  baseUrl: string
  wake?: Wake
  fetchImpl?: typeof fetch
  /** Give up after this long (a sleeping free-tier server needs about a minute). */
  timeoutMs?: number
}

type Phase = { kind: 'checking'; secs: number } | { kind: 'ready' } | { kind: 'failed' }

/** Tells the person when the server is still waking up or cannot be reached. Silent when it answers quickly. */
export function WakeBanner({ baseUrl, wake = wakeBackend, fetchImpl = fetch, timeoutMs = 90_000 }: WakeBannerProps) {
  const [phase, setPhase] = useState<Phase>({ kind: 'checking', secs: 0 })

  useEffect(() => {
    let alive = true
    void wake({
      fetch: ((path: string) => fetchImpl(baseUrl + path)) as typeof fetch,
      now: () => Date.now(),
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      timeoutMs,
      onTick: (ms) => { if (alive) setPhase((p) => (p.kind === 'checking' ? { kind: 'checking', secs: Math.floor(ms / 1000) } : p)) },
    }).then((r) => { if (alive) setPhase(r.ok ? { kind: 'ready' } : { kind: 'failed' }) })
    return () => { alive = false }
  }, [baseUrl, wake, fetchImpl, timeoutMs])

  if (phase.kind === 'ready' || (phase.kind === 'checking' && phase.secs < 2)) return null
  return (
    <p className={styles.banner} role="status" data-role="wake" data-phase={phase.kind}>
      {phase.kind === 'failed'
        ? `Can't reach Jarvis at ${baseUrl}. Check that the API is running, then reload.`
        : `Waking the server… ${phase.secs}s (the free plan sleeps when idle and can take about a minute).`}
    </p>
  )
}
