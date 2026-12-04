import { useEffect, useReducer, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import styles from './RunView.module.css'
import { VoiceOrb, type OrbState } from '../../design/VoiceOrb'
import type { ApprovalProof } from '../../lib/realtime/hubClient'
import { ApprovalCard } from '../approval/ApprovalCard'
import { PreviewLinks } from './PreviewLinks'
import { FeedbackBar } from './FeedbackBar'
import { sendFeedback } from '../../lib/api/feedback'
import { Timeline } from '../timeline/Timeline'
import { TalkBar } from '../talk/TalkBar'
import { Suggestions } from './Suggestions'
import { parseVoiceCommand } from '../../lib/voice/commands'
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
  /** Told whenever an approval starts or stops waiting, so the app can point there from other pages. */
  onNeedsOk?: (waiting: boolean) => void
  /** Opens the project view (files, code, live app). */
  onOpenProject?: () => void
  /** Called when a run finished after writing files, so the project view can refresh. */
  onFilesChanged?: () => void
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

export function RunView({ baseUrl, createRun, connect, speak, listen, stopListening, onNeedsOk, onOpenProject, onFilesChanged }: RunViewProps) {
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
  const wroteFiles = state.tools.some((t) => t.tool === 'fs.write' && t.phase === 'done')
  // Told ONCE per run (the callback is read through a ref: a parent that passes a new function on every render must never make this fire again and again).
  const filesChanged = useRef(onFilesChanged)
  filesChanged.current = onFilesChanged
  const reportedRun = useRef<string | null>(null)
  useEffect(() => {
    if (!wroteFiles || state.status !== 'succeeded' || reportedRun.current === runId.current) return
    reportedRun.current = runId.current
    filesChanged.current?.()
  }, [wroteFiles, state.status])
  const waiting = !!state.approval
  useEffect(() => { onNeedsOk?.(waiting); return () => onNeedsOk?.(false) }, [waiting, onNeedsOk])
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
    if (!t || latest.current.busy) return // the latest value, not the one from the render that created this function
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

  // What the spoken words should do depends on the latest run state, which the promise below would otherwise see stale.
  const latest = useRef({ state, busy, running })
  latest.current = { state, busy, running }

  /** Sends a decision or a stop and tells the person when it did not go through (the call may fail or be refused). */
  async function send(action: () => Promise<unknown> | undefined, failed: string) {
    try {
      const r = await action()
      if (r === false) setProblem(failed)
      else if (r && typeof r === 'object' && 'message' in r) setProblem(String((r as { message: unknown }).message))
    } catch { setProblem(failed) }
  }

  /**
   * "confirm", "cancel" and "stop" act on the run in progress and are never sent to the model as a request. A decision only applies to the
   * approval that was on screen when the person pressed to talk (pressedFor): a newer one must be read first. A spoken confirm only counts
   * for approvals that allow voice (tap_voice).
   */
  function handleSpoken(said: string, pressedFor: string | null) {
    const cmd = parseVoiceCommand(said)
    const { state: cur, busy: isBusy, running: isRunning } = latest.current
    const id = runId.current ?? ''
    if (cmd === 'stop') {
      if (isRunning) void send(() => hub.current?.stop(id), 'I could not stop it. Press Stop.')
      else setProblem('Nothing is running.')
      return
    }
    if (cmd === 'confirm' || cmd === 'cancel') {
      const a = cur.approval
      if (!a) { setProblem('There is nothing to confirm right now.'); return }
      if (a.approvalId !== pressedFor) { setProblem('A new approval appeared while you were speaking. Please read it and answer again.'); return }
      if (cmd === 'cancel') { void send(() => hub.current?.decide(id, a.approvalId, a.nonce, 'deny'), 'I could not deny that. Tap Deny.'); return }
      if (a.kind === 'tap_voice') { void send(() => hub.current?.decide(id, a.approvalId, a.nonce, 'approve'), 'I could not approve that. Tap Approve.'); return }
      setProblem('This one needs a tap on the card. I will not approve it by voice.')
      return
    }
    if (cmd === 'undo') { setProblem('Undo is not available yet.'); return }
    // A spoken request must not start a second run on top of the first (the typed box is blocked the same way).
    if (isRunning || isBusy) { setProblem('I am still working on the last request. Say stop or press Stop first, then ask again.'); return }
    void start(said)
  }

  // Hold to talk: pressing starts listening, letting go ends it and sends what was heard.
  function talkStart() {
    if (!listen || talking) return
    const pressedFor = latest.current.state.approval?.approvalId ?? null
    setTalking(true)
    void listen()
      .then((s) => { if (s) handleSpoken(s, pressedFor) })
      .catch((e) => setProblem(e instanceof Error ? e.message : 'Could not hear that.'))
      .finally(() => setTalking(false))
  }

  const decide = (verdict: 'approve' | 'deny', proof?: ApprovalProof, forApprovalId?: string) => {
    const a = state.approval
    if (a && verdict === 'approve' && forApprovalId !== a.approvalId) { setProblem('A new approval appeared. Please read it and answer again.'); return } // a PIN or count typed for another approval is never sent
    if (a) void send(() => hub.current?.decide(runId.current!, a.approvalId, a.nonce, verdict, proof), 'I could not send that decision.')
  }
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
        <PreviewLinks baseUrl={baseUrl} tools={state.tools} onOpenProject={onOpenProject} />
        {(state.status === 'succeeded' || state.status === 'failed') && runId.current && (
          <FeedbackBar key={runId.current} send={(rating, note) => sendFeedback(baseUrl, runId.current!, rating, note)} />
        )}
        <Timeline tools={state.tools} waitingFor={state.approval ? { title: stepTitle(state.approval.tool ?? ''), tier: 'T2' } : null} />
        {state.approval && (
          <div ref={approvalRef} className={styles.approval}>
            <ApprovalCard key={state.approval.approvalId} approval={state.approval} canSpeak={!!listen} onApprove={(proof, id) => decide('approve', proof, id)} onDeny={() => decide('deny')} />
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
