import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { listFiles, readFile, type WorkspaceEntry, type WorkspaceFile } from '../../lib/api/workspace'
import { codeLines, fileLabel, firstFile, previewFor, treeRows } from '../../lib/work/projectTree'
import { previewUrl } from '../../lib/work/previewTargets'
import styles from './ProjectView.module.css'

export type ProjectViewProps = {
  baseUrl: string
  /** Changes whenever Jarvis may have written something, so the files and the preview refresh. */
  refreshKey?: number
  /** For tests: replace the network. */
  api?: { list: typeof listFiles; read: typeof readFile }
}

const defaultApi = { list: listFiles, read: readFile } // a module constant: a new object each render would refetch forever

type Tab = 'files' | 'code' | 'preview'

/**
 * The project, like a real editor: files on the left, the code of the selected file in the middle, and the running app on the right.
 * On a phone the three become tabs. Read only: Jarvis changes files, this screen only shows them.
 */
export function ProjectView({ baseUrl, refreshKey = 0, api = defaultApi }: ProjectViewProps) {
  const [entries, setEntries] = useState<WorkspaceEntry[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [file, setFile] = useState<WorkspaceFile | null>(null)
  const [closed, setClosed] = useState<Set<string>>(new Set())
  const [tab, setTab] = useState<Tab>('code')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [frameKey, setFrameKey] = useState(0)
  const seq = useRef(0)

  const load = useCallback(async () => {
    const mine = ++seq.current
    setLoading(true)
    try {
      const list = await api.list(baseUrl)
      if (mine !== seq.current) return
      setEntries(list)
      setError('')
      setSelected((cur) => (cur && list.some((e) => e.path === cur && e.kind === 'file') ? cur : firstFile(list)))
      setFrameKey((k) => k + 1)
    } catch (e) { if (mine === seq.current) setError(e instanceof Error ? e.message : 'Could not load the project.') }
    finally { if (mine === seq.current) setLoading(false) }
  }, [api, baseUrl])
  useEffect(() => { void load() }, [load, refreshKey]) // a newer load makes an older one stale (seq); nothing else cancels a load, so loading can never get stuck

  useEffect(() => {
    if (!selected) { setFile(null); return }
    let alive = true
    api.read(baseUrl, selected).then((f) => { if (alive) setFile(f) }).catch((e: unknown) => { if (alive) setFile({ path: selected, text: e instanceof Error ? e.message : 'Could not open that file.', binary: false }) })
    return () => { alive = false }
  }, [api, baseUrl, selected, frameKey])

  const rows = useMemo(() => treeRows(entries, closed), [entries, closed])
  const page = previewFor(selected, entries)
  const lines = file?.text !== undefined ? codeLines(file.text) : []
  const toggle = (path: string) => setClosed((c) => { const n = new Set(c); if (n.has(path)) n.delete(path); else n.add(path); return n })
  const open = (path: string) => { setSelected(path); setTab('code') }

  return (
    <section className={styles.root} aria-label="Project" data-role="project">
      <div className={styles.bar}>
        <strong className={styles.title}>Project</strong>
        <button type="button" className={styles.small} onClick={() => void load()} disabled={loading} data-role="project-refresh">Refresh</button>
        {page && <a className={styles.small} href={previewUrl(baseUrl, page)} target="_blank" rel="noopener noreferrer" data-role="project-open">Open app in a new tab</a>}
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {!error && !loading && entries.length === 0 && <p className={styles.note}>Nothing here yet. Ask Jarvis to build something and it will show up here.</p>}

      <div className={styles.tabs} role="tablist" aria-label="Project panels">
        {(['files', 'code', 'preview'] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={styles.tab} onClick={() => setTab(t)}>{t === 'files' ? 'Files' : t === 'code' ? 'Code' : 'App'}</button>
        ))}
      </div>

      <div className={styles.panes}>
        <nav className={styles.files} data-active={tab === 'files'} aria-label="Files" data-role="project-files">
          {rows.map((r) => r.kind === 'dir'
            ? <button key={r.path} type="button" className={styles.row} style={{ paddingLeft: `${8 + r.depth * 14}px` }} onClick={() => toggle(r.path)} aria-expanded={!closed.has(r.path)}>{closed.has(r.path) ? '▸' : '▾'} {r.name}</button>
            : <button key={r.path} type="button" className={styles.row} data-selected={r.path === selected} style={{ paddingLeft: `${8 + r.depth * 14}px` }} onClick={() => open(r.path)} title={fileLabel(r.path)}>{r.name}</button>)}
        </nav>

        <div className={styles.code} data-active={tab === 'code'} data-role="project-code" aria-label="Code">
          {selected && <p className={styles.path}>{selected} · {fileLabel(selected)}{file?.truncated ? ' · cut at 200 KB' : ''}</p>}
          {file?.binary && <p className={styles.note}>This is not a text file, so there is nothing to show.</p>}
          {!file?.binary && lines.length > 0 && (
            <pre className={styles.pre} tabIndex={0}>{lines.map((l) => <span key={l.n} className={styles.line}><span className={styles.num} aria-hidden="true">{l.n}</span>{l.text}{'\n'}</span>)}</pre>
          )}
        </div>

        <div className={styles.preview} data-active={tab === 'preview'} data-role="project-preview" aria-label="App">
          {page
            ? <iframe key={`${page}-${frameKey}`} className={styles.frame} title="Live app" src={previewUrl(baseUrl, page)} referrerPolicy="no-referrer" />
            : <p className={styles.note}>There is no web page in this project to show yet.</p>}
        </div>
      </div>
    </section>
  )
}
