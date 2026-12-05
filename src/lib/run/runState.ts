// Turns the server's event stream (agent-events.md) into what the screen shows. Pure: never changes its input, ignores replays.

export type ToolItem = { callId: string; tool: string; tier?: string; phase: 'running' | 'done' | 'failed' | 'denied'; summary?: string }
export type Approval = { approvalId: string; nonce: string; title: string; spoken: string; tool?: string; args?: string; plan?: string; kind?: string }
export type RunStatus = 'idle' | 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled'
export type Voice = 'idle' | 'listening' | 'thinking' | 'speaking' | 'needs_confirm'

export type RunState = {
  lastSeq: number
  status: RunStatus
  voice: Voice
  tools: ToolItem[]
  approval: Approval | null
  caption: string
  final: string | null
  spoken: string | null
  error: string | null
  /** The server's own plain-language reason, shown when the code has no fixed sentence. */
  errorMessage: string | null
}

export type RunEvent = { seq: number; type: string; data: Record<string, unknown> }

export const initialRunState: RunState = { lastSeq: 0, status: 'idle', voice: 'idle', tools: [], approval: null, caption: '', final: null, spoken: null, error: null, errorMessage: null }

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)
const STATUSES: RunStatus[] = ['queued', 'running', 'succeeded', 'failed', 'cancelled']
const VOICES: Voice[] = ['idle', 'listening', 'thinking', 'speaking', 'needs_confirm']

export function reduceRun(state: RunState, e: RunEvent): RunState {
  if (e.seq <= state.lastSeq) return state
  const s: RunState = { ...state, lastSeq: e.seq }
  const d = e.data ?? {}

  switch (e.type) {
    case 'run.status': {
      const v = str(d.status) as RunStatus | undefined
      return v && STATUSES.includes(v) ? { ...s, status: v } : s
    }
    case 'voice.state': {
      const v = str(d.state) as Voice | undefined
      return v && VOICES.includes(v) ? { ...s, voice: v } : s
    }
    case 'reply.delta': {
      const t = str(d.text)
      return t ? { ...s, caption: s.caption + t } : s
    }
    case 'reply.final': {
      const md = str(d.markdown)
      return md === undefined ? s : { ...s, final: md, spoken: str(d.spoken) ?? md, caption: md }
    }
    case 'tool.call':
      return toolCall(s, d)
    case 'approval.requested': {
      const id = str(d.approvalId)
      const nonce = str(d.nonce)
      if (!id || !nonce) return s
      const preview = (d.preview ?? {}) as Record<string, unknown>
      return { ...s, approval: { approvalId: id, nonce, title: str(d.title) ?? 'Allow this action?', spoken: str(d.spoken) ?? '', tool: str(preview.tool), args: str(preview.args), plan: str(preview.plan), kind: str(d.kind) } }
    }
    case 'approval.resolved':
      return s.approval && s.approval.approvalId === str(d.approvalId) ? { ...s, approval: null } : s
    case 'error':
      return { ...s, error: str(d.code) ?? 'error', errorMessage: str(d.message)?.slice(0, 600) ?? null }
    default:
      return s
  }
}

function toolCall(s: RunState, d: Record<string, unknown>): RunState {
  const callId = str(d.callId)
  const phase = str(d.phase)
  if (!callId || !phase) return s
  const tool = str(d.tool) ?? 'tool'
  const existing = s.tools.findIndex((t) => t.callId === callId)
  const decision = (d.decision ?? {}) as Record<string, unknown>
  let item: ToolItem
  if (phase === 'started') item = { callId, tool, tier: str(d.tier), phase: 'running' }
  else if (phase === 'finished') item = { callId, tool, tier: existing >= 0 ? s.tools[existing].tier : undefined, phase: d.ok === false ? 'failed' : 'done', summary: str(d.resultSummary) }
  else if (phase === 'denied') item = { callId, tool, phase: 'denied', summary: str(decision.rule) }
  else return s
  const tools = existing >= 0 ? s.tools.map((t, i) => (i === existing ? item : t)) : [...s.tools, item]
  return { ...s, tools }
}
