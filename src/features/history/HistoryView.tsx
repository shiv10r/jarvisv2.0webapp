import { useCallback, useEffect, useRef, useState } from 'react'
import { listAudit, listRuns, type AuditRow, type RunSummary } from '../../lib/api/read'
import { auditSummary } from '../../lib/ui/auditSummary'
import { filterAudit } from '../../lib/ui/filterAudit'
import { formatDuration } from '../../lib/ui/formatDuration'
import { groupRunsByDay } from '../../lib/ui/groupRunsByDay'
import { pluralize } from '../../lib/ui/pluralize'
import { statusLabel } from '../../lib/ui/statusLabel'
import styles from './HistoryView.module.css'

type Props = { baseUrl: string; list?: typeof listRuns; audit?: typeof listAudit; now?: () => Date }
type Tab = 'runs' | 'audit'

/** Past runs grouped by day, and the audit trail. Read only: nothing here starts or changes anything. */
export function HistoryView({ baseUrl, list = listRuns, audit = listAudit, now = () => new Date() }: Props) {
  const [tab, setTab] = useState<Tab>('runs')
  const [runs, setRuns] = useState<RunSummary[]>([])
  const [rows, setRows] = useState<AuditRow[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [decision, setDecision] = useState('')
  const [tool, setTool] = useState('')

  const seq = useRef(0)
  const load = useCallback(async () => {
    const mine = ++seq.current
    setLoading(true)
    setError('')
    try {
      const [r, a] = await Promise.all([list(baseUrl, 50), audit(baseUrl, 100)])
      if (mine !== seq.current) return // a newer load has started, or the screen is gone
      setRuns(r.items)
      setRows(a.items)
    } catch (e) {
      if (mine === seq.current) setError(e instanceof Error ? e.message : 'Could not load')
    } finally {
      if (mine === seq.current) setLoading(false)
    }
  }, [baseUrl, list, audit])
  useEffect(() => { void load(); return () => { seq.current++ } }, [load])

  const byId = new Map(runs.map((r) => [r.id, r]))
  // groupRunsByDay buckets by UTC day; shifting by the local offset makes the buckets local days.
  const shift = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  const groups = groupRunsByDay(runs.map((r) => { const t = new Date(r.createdAt); return { id: r.id, startedAt: Number.isNaN(t.getTime()) ? r.createdAt : shift(t).toISOString(), title: r.title } }), shift(now()))
  const normalized = rows.map((r) => ({ at: r.at, decision: r.decision === 'require_approval' ? 'ask' : r.decision ?? '', tool: r.tool ?? '', row: r }))
  const shown = filterAudit(normalized, { decision: decision || undefined, tool: tool || undefined, limit: 100 }) as typeof normalized

  return (
    <section className={styles.root} aria-label="History" data-role="history">
      <div className={styles.tabs} role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'runs'} onClick={() => setTab('runs')}>Runs</button>
        <button type="button" role="tab" aria-selected={tab === 'audit'} onClick={() => setTab('audit')}>Audit</button>
        <button type="button" className={styles.refresh} onClick={() => void load()}>Refresh</button>
      </div>
      {loading && <p role="status" className={styles.note}>Loading…</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {!loading && !error && tab === 'runs' && (runs.length === 0
        ? <p className={styles.note}>No runs yet. Ask Jarvis something.</p>
        : groups.map((g) => (
          <div key={g.label}>
            <h3 className={styles.day}>{g.label} · {pluralize(g.runs.length, 'run')}</h3>
            <ul className={styles.list}>
              {g.runs.map((r) => {
                const full = byId.get(r.id)
                const st = statusLabel(full?.status)
                const ms = full?.endedAt ? Date.parse(full.endedAt) - Date.parse(full.createdAt) : NaN
                return (
                  <li key={r.id} className={styles.item}>
                    <span className={styles.title}>{r.title || 'Untitled'}</span>
                    <span className={styles.meta}>
                      <span data-tone={st.tone}>{st.text}</span>
                      {Number.isFinite(ms) && ms >= 0 ? ` · ${formatDuration(ms)}` : ''}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )))}
      {!loading && !error && tab === 'audit' && (
        <>
          <div className={styles.filters}>
            <label>Decision{' '}
              <select value={decision} onChange={(e) => setDecision(e.target.value)}>
                <option value="">All</option>
                <option value="allow">Allowed</option>
                <option value="deny">Blocked</option>
                <option value="ask">Asked</option>
              </select>
            </label>
            <label>Tool{' '}
              <input value={tool} onChange={(e) => setTool(e.target.value)} placeholder="e.g. fs" />
            </label>
          </div>
          {shown.length === 0 ? <p className={styles.note}>Nothing recorded for this filter.</p> : (
            <ul className={styles.list}>
              {shown.map(({ row: r }) => (
                <li key={r.id} className={styles.item}>
                  <span className={styles.title}>{auditSummary({ tool: r.tool ?? undefined, decision: r.decision ?? undefined, tier: r.tier ?? undefined })}</span>
                  <span className={styles.meta}>{Number.isNaN(Date.parse(r.at)) ? '' : new Date(r.at).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
