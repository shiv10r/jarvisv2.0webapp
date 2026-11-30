import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import styles from './RunView.module.css'
import { initialRunState, reduceRun, type RunEvent, type RunState } from '../../lib/run/runState'
import type { ConnectHub, Hub } from '../../lib/realtime/hubClient'

export type RunViewProps = {
  baseUrl: string
  createRun: (baseUrl: string, text: string) => Promise<string>
  connect: ConnectHub
  speak?: (text: string) => void
  /** Push-to-talk: resolves with what was said. Omit where the browser cannot listen. */
  listen?: () => Promise<string>
}

const ERRORS: Record<string, string> = {
  provider_unavailable: 'The model is not available right now. Try again in a moment.',
  step_limit: 'That took too many steps, so I stopped.',
  timeout: 'The model took too long to answer.',
}

// A new run starts from a clean state: the previous run's sequence numbers must not make the new events look like replays.
type Action = { kind: 'reset' } | { kind: 'event'; event: RunEvent }
const reducer = (s: RunState, a: Action): RunState => (a.kind === 'reset' ? initialRunState : reduceRun(s, a.event))

// Shows exactly what the human is approving: the tool arguments, pretty-printed and cut at 600 characters. Plain text only.
function prettyArgs(raw: string): string {
  let text = raw
  try { text = JSON.stringify(JSON.parse(raw), null, 2) } catch { /* show it as received */ }
  return text.length > 600 ? text.slice(0, 600) + '\n... (cut)' : text
}

const ORB: Record<string, string> = { idle: 'Ready', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking', needs_confirm: 'Waiting for you' }

export function RunView({ baseUrl, createRun, connect, speak, listen }: RunViewProps) {
  const [state, dispatch] = useReducer(reducer, initialRunState)
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const hub = useRef<Hub | null>(null)
  const runId = useRef<string | null>(null)
  const spokenFor = useRef<string | null>(null)

  useEffect(() => {
    if (state.spoken && speak && spokenFor.current !== state.spoken && state.status === 'succeeded') { spokenFor.current = state.spoken; speak(state.spoken) }
  }, [state.spoken, state.status, speak])
  useEffect(() => () => { void hub.current?.close() }, [])

  async function start(prompt: string) {
    const t = prompt.trim()
    if (!t || busy) return
    setProblem(null); setBusy(true); setText(''); spokenFor.current = null
    try {
      await hub.current?.close(); hub.current = null
      dispatch({ kind: 'reset' })
      const id = await createRun(baseUrl, t)
      runId.current = id
      hub.current = await connect(baseUrl, (event) => dispatch({ kind: 'event', event }))
      await hub.current.joinRun(id)
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'Something went wrong.')
    } finally { setBusy(false) }
  }

  const onSubmit = (e: FormEvent) => { e.preventDefault(); void start(text) }
  const running = state.status === 'running' || state.status === 'queued'
  const answer = state.final ?? state.caption
  const err = state.error ? (ERRORS[state.error] ?? 'Something went wrong.') : problem

  return (
    <section className={styles.run} aria-label="Run">
      <div className={styles.orb} data-role="orb" data-state={state.voice} aria-live="polite">{ORB[state.voice] ?? 'Ready'}</div>

      {state.tools.length > 0 && (
        <ul className={styles.tools} data-role="tools" aria-label="Steps">
          {state.tools.map((t) => (
            <li key={t.callId} data-phase={t.phase}>
              <strong>{t.tool}</strong> {t.tier ? <small>{t.tier}</small> : null} <span>{t.phase}</span>{t.summary ? <em> {t.summary}</em> : null}
            </li>
          ))}
        </ul>
      )}

      {state.approval && (
        <div className={styles.approval} data-role="approval" role="alertdialog" aria-label="Approval needed">
          <p>{state.approval.title}</p>
          {state.approval.args && <pre data-role="approval-args" className={styles.args}>{prettyArgs(state.approval.args)}</pre>}
          <button type="button" data-role="approve" onClick={() => void hub.current?.decide(runId.current!, state.approval!.approvalId, state.approval!.nonce, 'approve')}>Approve</button>
          <button type="button" data-role="deny" onClick={() => void hub.current?.decide(runId.current!, state.approval!.approvalId, state.approval!.nonce, 'deny')}>Deny</button>
        </div>
      )}

      {answer && (
        <div className={styles.answer} data-role="answer">
          <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{answer}</ReactMarkdown>
        </div>
      )}
      {err && <p className={styles.problem} data-role="problem" role="alert">{err}</p>}

      <form className={styles.form} onSubmit={onSubmit}>
        <input name="prompt" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask Jarvis, for example: list the files" aria-label="Your request" autoComplete="off" />
        {listen && <button type="button" data-role="mic" aria-label="Speak" onClick={() => void listen().then((s) => s && void start(s)).catch((e) => setProblem(e instanceof Error ? e.message : 'Could not hear that.'))}>Mic</button>}
        <button type="submit" disabled={busy || running}>Send</button>
        {running && <button type="button" data-role="stop" onClick={() => void hub.current?.stop(runId.current!)}>Stop</button>}
      </form>
    </section>
  )
}
