import { useEffect, useRef, useState } from 'react'
import { deleteNote, getNotes, type Note } from './memoryApi'
import styles from './MemoryPanel.module.css'

type Props = { baseUrl: string; load?: typeof getNotes; remove?: typeof deleteNote }

/** What Jarvis remembers: plain notes, each forgotten only after a second tap. */
export function MemoryPanel({ baseUrl, load = getNotes, remove = deleteNote }: Props) {
  const [notes, setNotes] = useState<Note[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState('')
  const seq = useRef(0)

  useEffect(() => {
    const mine = ++seq.current
    setLoading(true)
    setError('')
    load(baseUrl)
      .then((n) => { if (mine === seq.current) { setNotes(n); setLoading(false) } })
      .catch((e) => { if (mine === seq.current) { setError(e instanceof Error ? e.message : 'Could not load'); setLoading(false) } })
    return () => { seq.current++ }
  }, [baseUrl, load])

  const forget = async (id: string) => {
    if (confirm !== id) { setConfirm(id); return }
    try {
      await remove(baseUrl, id)
      setNotes((n) => n.filter((x) => x.id !== id))
      setConfirm('')
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not forget it')
    }
  }

  return (
    <section className={styles.root} aria-label="Memory" data-role="memory">
      <h3 className={styles.title}>What Jarvis remembers</h3>
      {loading && <p role="status" className={styles.note}>Loading…</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {!loading && !error && notes.length === 0 && (
        <p className={styles.note}>Nothing yet. Ask Jarvis to remember something and approve it.</p>
      )}
      {notes.length > 0 && (
        <ul className={styles.list}>
          {notes.map((n) => (
            <li key={n.id} className={styles.item}>
              <span className={styles.text}>{n.text}</span>
              <button
                type="button"
                aria-label={`Forget: ${n.text.slice(0, 40)}`}
                data-danger={confirm === n.id}
                onClick={() => void forget(n.id)}
              >
                {confirm === n.id ? 'Confirm forget' : 'Forget'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
