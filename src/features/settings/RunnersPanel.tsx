import { useCallback, useEffect, useRef, useState } from 'react'
import { createPairingCode, listRunners, revokeRunner, type PairingCode, type Runner } from '../../lib/api/runners'
import styles from './RunnersPanel.module.css'

type Api = { list: typeof listRunners; create: typeof createPairingCode; revoke: typeof revokeRunner }
type Props = { baseUrl: string; api?: Api }

// A module constant: a new object on every render would change `load` and refetch forever.
const defaultApi: Api = { list: listRunners, create: createPairingCode, revoke: revokeRunner }

/** Computers paired with Jarvis: list them, get a one-time pairing code, forget one. The code is shown once and never stored. */
export function RunnersPanel({ baseUrl, api = defaultApi }: Props) {
  const [runners, setRunners] = useState<Runner[]>([])
  const [code, setCode] = useState<PairingCode | null>(null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState('')
  const seq = useRef(0)

  const load = useCallback(async () => {
    const mine = ++seq.current
    try {
      const r = await api.list(baseUrl)
      if (mine === seq.current) { setRunners(r); setError('') }
    } catch (e) { if (mine === seq.current) setError(e instanceof Error ? e.message : 'Could not load') }
  }, [baseUrl, api])
  useEffect(() => { setCode(null); void load(); return () => { seq.current++ } }, [load, baseUrl])

  const pair = async () => {
    try { setCode(await api.create(baseUrl)); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Could not create a code') }
  }
  const forget = async (id: string) => {
    setConfirm('')
    try { await api.revoke(baseUrl, id) } catch (e) { setError(e instanceof Error ? e.message : 'Could not remove it') }
    await load() // reload either way: a 404 means it is already gone
  }

  return (
    <section className={styles.root} aria-label="Runners" data-role="runners">
      <h3>Paired computers</h3>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {runners.length === 0 && !error && <p className={styles.note}>None paired yet.</p>}
      <ul className={styles.list}>
        {runners.map((r) => (
          <li key={r.id} className={styles.item}>
            <span>{r.name} · {r.os} · {r.online ? 'online' : 'offline'}</span>
            {confirm === r.id
              ? <span><button type="button" onClick={() => void forget(r.id)}>Yes, remove {r.name}</button> <button type="button" onClick={() => setConfirm('')}>Keep</button></span>
              : <button type="button" onClick={() => setConfirm(r.id)}>Remove</button>}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => void pair()}>Pair a new computer</button>
      {code && (
        <p data-role="code" className={styles.code}>
          Type this code on the computer: <strong>{code.code}</strong>. It works once, until {Number.isNaN(Date.parse(code.expiresAt)) ? 'it expires' : new Date(code.expiresAt).toLocaleTimeString()}.
        </p>
      )}
    </section>
  )
}
