import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import type { RunEvent } from '../run/runState'
import { authHeaders, getToken } from '../auth/session.ts'

/** What proves an approval: a tap, a tap with the typed count, or the owner PIN. The server checks it; the browser only carries it. */
export type ApprovalProof = { method: 'tap'; spokenCount?: number } | { method: 'pin'; pin: string }
/** true: done. false: failed. An object: failed for a reason the person can act on. */
export type DecideResult = boolean | { ok: false; message: string }

export type Hub = {
  joinRun(runId: string): Promise<void>
  decide(runId: string, approvalId: string, nonce: string, decision: 'approve' | 'deny', proof?: ApprovalProof): Promise<DecideResult>
  stop(runId: string): Promise<void>
  close(): Promise<void>
}
export type ConnectHub = (baseUrl: string, onEvent: (e: RunEvent) => void, onClose?: () => void) => Promise<Hub>

const post = (baseUrl: string, path: string, body: unknown) =>
  fetch(baseUrl + path, { method: 'POST', headers: { 'content-type': 'application/json', 'Idempotency-Key': crypto.randomUUID(), ...authHeaders() }, body: JSON.stringify(body) })

/** Plain words for the refusals a person can fix. Never echoes anything the server or the person typed. */
export function reasonFor(status: number): string {
  if (status === 422) return 'That did not match. Check it and try again.'
  if (status === 429) return 'Too many wrong tries. PIN approvals are locked for a while. Try again later.'
  if (status === 403) return 'This device is not allowed to approve that. Use your trusted desktop.'
  if (status === 409) return 'That approval has expired or was already used.'
  return 'I could not send that decision.'
}

/** The live connection to /hubs/agent (SignalR). Events arrive as { type, seq, data } and are handed to onEvent. */
export const connectHub: ConnectHub = async (baseUrl, onEvent, onClose) => {
  const conn = new HubConnectionBuilder().withUrl(`${baseUrl}/hubs/agent`, { accessTokenFactory: () => getToken() }).withAutomaticReconnect().configureLogging(LogLevel.Warning).build()
  conn.on('event', (env: { type: string; seq: number; data: Record<string, unknown> }) => onEvent({ type: env.type, seq: env.seq, data: env.data }))
  conn.onclose(() => onClose?.())
  await conn.start()
  return {
    joinRun: async (runId) => { await conn.invoke('JoinRun', runId, 0) },
    // Decisions and stop go through the secured REST routes (nonce, proof, caller and device checks), never through the hub.
    decide: async (_runId, approvalId, nonce, decision, proof = { method: 'tap' }) => {
      const res = await post(baseUrl, `/api/v1/approvals/${encodeURIComponent(approvalId)}/decision`, { decision, nonce, proof })
      return res.ok ? true : { ok: false, message: reasonFor(res.status) }
    },
    stop: async (runId) => { await post(baseUrl, `/api/v1/runs/${encodeURIComponent(runId)}/stop`, { reason: 'button' }) },
    close: () => conn.stop(),
  }
}
