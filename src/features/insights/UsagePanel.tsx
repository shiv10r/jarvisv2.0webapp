import { useEffect, useRef, useState } from 'react'
import { getUsage, type Usage, type UsageGroup } from './usageApi'
import styles from './UsagePanel.module.css'

type Props = { baseUrl: string; load?: typeof getUsage }

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`
const dollars = (n: number) => `$${n.toFixed(4)}`

const COLUMNS = ['Name', 'Calls', 'Tokens in', 'Tokens out', 'Cost', 'p50', 'p95']

function GroupTable({ title, groups }: { title: string; groups: UsageGroup[] }) {
  return (
    <div>
      <h4 className={styles.tableTitle}>{title}</h4>
      <div className={styles.scroll}>
        {/* Roles are spelled out because the phone layout changes display, which can drop table semantics. data-label names each figure there. */}
        <table className={styles.table} role="table">
          <thead role="rowgroup">
            <tr role="row">
              {COLUMNS.map((c) => <th key={c} role="columnheader">{c}</th>)}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {groups.map((g) => (
              <tr key={g.name} role="row">
                <td role="cell">{g.name}</td>
                {[g.calls, g.inputTokens, g.outputTokens, dollars(g.costUsd), seconds(g.latencyP50Ms), seconds(g.latencyP95Ms)].map((v, i) => (
                  <td key={COLUMNS[i + 1]} role="cell" data-label={COLUMNS[i + 1]}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Read-only usage: calls, tokens, cost and latency, split by task and by model. */
export function UsagePanel({ baseUrl, load = getUsage }: Props) {
  const [usage, setUsage] = useState<Usage | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const seq = useRef(0)

  useEffect(() => {
    const mine = ++seq.current
    setLoading(true)
    setError('')
    load(baseUrl)
      .then((u) => { if (mine === seq.current) { setUsage(u); setLoading(false) } })
      .catch((e) => { if (mine === seq.current) { setError(e instanceof Error ? e.message : 'Could not load'); setLoading(false) } })
    return () => { seq.current++ }
  }, [baseUrl, load])

  const total = usage?.total
  return (
    <section className={styles.root} aria-label="Usage" data-role="usage">
      <h3 className={styles.title}>Usage</h3>
      {loading && <p role="status" className={styles.note}>Loading…</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {!loading && !error && total && total.calls === 0 && <p className={styles.note}>No model calls yet.</p>}
      {!loading && !error && total && total.calls > 0 && (
        <>
          <dl className={styles.totals}>
            <div><dt>Calls</dt><dd>{total.calls}</dd></div>
            <div><dt>Tokens in + out</dt><dd>{total.inputTokens} in + {total.outputTokens} out</dd></div>
            <div><dt>Cost</dt><dd>{dollars(total.costUsd)}</dd></div>
            <div><dt>Typical latency (p50)</dt><dd>{seconds(total.latencyP50Ms)}</dd></div>
            <div><dt>Slow latency (p95)</dt><dd>{seconds(total.latencyP95Ms)}</dd></div>
          </dl>
          {total.costUsd === 0 && <p className={styles.note}>Cost shows 0 until prices are set.</p>}
          <GroupTable title="By task" groups={usage.byRole ?? []} />
          <GroupTable title="By model" groups={usage.byModel ?? []} />
        </>
      )}
    </section>
  )
}
