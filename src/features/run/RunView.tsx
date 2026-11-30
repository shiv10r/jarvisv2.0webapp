import { useEffect, useReducer, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import styles from './RunView.module.css'
import { VoiceOrb, type OrbState } from '../../design/VoiceOrb'
import { ApprovalCard } from '../approval/ApprovalCard'
import { Timeline } from '../timeline/Timeline'
import { TalkBar } from '../talk/TalkBar'
import { Suggestions } from './Suggestions'
import { initialRunState, reduceRun, type RunEvent, type RunState } from '../../lib/run/runState'
import { stepTitle } from '../../lib/work/stepTitles'
import type { ConnectHub, Hub } from '../../lib/realtime/hubClient'

export type RunViewProps = {
  baseUrl: string
  createRun: (baseUrl: string, text: string) => Promise<string>
  connect: ConnectHub
  speak?: (text: string) => void
  /** Push-to-talk: resolves with what was said. Omit where the browser cannot listen. */
  listen?: () => Promise<string>
  /** Ends the current listening session when the person lets go of the talk button. */
  stopListening?: () => void
}

const ERRORS: Record<string, string> = {
  provider_unavailable: 'The model is not available right now. Try again in a moment.',
  step_limit: 'That took too many steps, so I stopped.',
  timeout: 'The model took too long to answer.',
}

// A new run starts from a clean state: the previous run's sequence numbers must not make the new events look like replays.
type Action = { kind: 'reset' } | { kind: 'event'; event: RunEvent }
const reducer = (s: RunState, a: Action): RunState => (a.kind === 'reset' ? initialRunState : reduceRun(s, a.event))

/** Which look the orb has: the microphone wins, then a blocked step or error, then what the run is doing. */
function orbState(talking: boolean, state: RunState, blocked: boolean): OrbState {
  if (talking) return 'listening'
  if (blocked) return 'blocked'
  if (state.approval) return 'needs_confirm'
  if (state.voice === 'thinking' || state.status === 'running' || state.status === 'queued') return state.voice === 'speaking' ? 'speaking' : 'thinking'
  return state.voice === 'speaking' ? 'speaking' : 'idle'
}

export function RunView({ baseUrl, createRun, connect, speak, listen, stopListening }: RunViewProps) {
  const [state, dispatch] = useReducer(reducer, initialRunState)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [talking, setTalking] = useState(false)
  const [heard, setHeard] = useState('')
  const running = state.status === 'running' || state.status === 'queued'
  const hub = useRef<Hub | null>(null)
  const runId = useRef<string | null>(null)
  const spokenFor = useRef<string | null>(null)

  useEffect(() => {
    if (state.spoken && speak && spokenFor.current !== state.spoken && state.status === 'succeeded') { spokenFor.current = state.spoken; speak(state.spoken) }
  }, [state.spoken, state.status, speak])
  useEffect(() => () => { void hub.current?.close() }, [])
  // When Jarvis needs an OK, bring the card into view: on a phone it must never sit hidden behind the talk bar.
  const approvalRef = useRef<HTMLDivElement>(null)
  // Keyboard and screen-reader users are moved to the card too (the card itself, never the Approve button, so Approve is not the default).
  useEffect(() => {
    if (!state.approval) return
    const card = approvalRef.current
    card?.scrollIntoView?.({ block: 'center' })
    card?.querySelector<HTMLElement>('[data-role="approval"]')?.focus({ preventScroll: true })
  }, [state.approval])

  async function start(prompt: string) {
    const t = prompt.trim()
    if (!t || busy) return
    setProblem(null); setBusy(true); setHeard(t); spokenFor.current = null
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

  // Hold to talk: pressing starts listening, letting go ends it and sends what was heard.
  function talkStart() {
    if (!listen || talking) return
    // A spoken request must not start a second run on top of the first (the typed box is blocked the same way).
    if (running || busy) { setProblem('I am still working on the last request. Press Stop first, then ask again.'); return }
    setTalking(true)
    void listen()
      .then((s) => { if (s) void start(s) })
      .catch((e) => setProblem(e instanceof Error ? e.message : 'Could not hear that.'))
      .finally(() => setTalking(false))
  }

  const decide = (verdict: 'approve' | 'deny') => { if (state.approval) void hub.current?.decide(runId.current!, state.approval.approvalId, state.approval.nonce, verdict) }
  const answer = state.final ?? (state.caption || null)
  const error = problem ?? (state.error ? (ERRORS[state.error] ?? 'Something went wrong.') : null)
  const denied = state.tools.some((t) => t.phase === 'denied')
  const empty = !heard && !answer && state.tools.length === 0 && !error

  return (
    <section className={styles.screen} aria-label="Run">
      <div className={styles.stage}>
        <VoiceOrb state={orbState(talking, state, denied || !!error)} />
        {heard && <p className={styles.heard} data-role="heard">“{heard}”</p>}
        {empty && <Suggestions onPick={(t) => void start(t)} disabled={busy} />}
        {answer && (
          <div className={styles.answer} data-role="answer">
            <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{answer}</ReactMarkdown>
          </div>
        )}
        {error && (
          <div className={styles.problem} data-role="problem" role="alert">
            <p>{error}</p>
            {heard && <button type="button" onClick={() => void start(heard)} disabled={busy}>Retry</button>}
          </div>
        )}
      </div>

      <div className={styles.side}>
        <Timeline tools={state.tools} waitingFor={state.approval ? { title: stepTitle(state.approval.tool ?? ''), tier: 'T2' } : null} />
        {state.approval && (
          <div ref={approvalRef} className={styles.approval}>
            <ApprovalCard approval={state.approval} onApprove={() => decide('approve')} onDeny={() => decide('deny')} />
          </div>
        )}
      </div>

      <TalkBar
        talking={talking}
        canTalk={!!listen}
        running={running}
        busy={busy}
        onTalkStart={talkStart}
        onTalkEnd={() => stopListening?.()}
        onSend={(t) => void start(t)}
        onStop={() => void hub.current?.stop(runId.current!)}
      />
    </section>
  )
}
