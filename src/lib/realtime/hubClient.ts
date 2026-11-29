import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import type { RunEvent } from '../run/runState'
import { authHeaders, getToken } from '../auth/session'

export type Hub = {
  joinRun(runId: string): Promise<void>
  decide(runId: string, approvalId: string, nonce: string, decision: 'approve' | 'deny'): Promise<boolean>
  stop(runId: string): Promise<void>
  close(): Promise<void>
}
export type ConnectHub = (baseUrl: string, onEvent: (e: RunEvent) => void, onClose?: () => void) => Promise<Hub>

const post = (baseUrl: string, path: string, body: unknown) =>
  fetch(baseUrl + path, { method: 'POST', headers: { 'content-type': 'application/json', 'Idempotency-Key': crypto.randomUUID(), ...authHeaders() }, body: JSON.stringify(body) })

/** The live connection to /hubs/agent (SignalR). Events arrive as { type, seq, data } and are handed to onEvent. */
export const connectHub: ConnectHub = async (baseUrl, onEvent, onClose) => {
  const conn = new HubConnectionBuilder().withUrl(`${baseUrl}/hubs/agent`, { accessTokenFactory: () => getToken() }).withAutomaticReconnect().configureLogging(LogLevel.Warning).build()
  conn.on('event', (env: { type: string; seq: number; data: Record<string, unknown> }) => onEvent({ type: env.type, seq: env.seq, data: env.data }))
  conn.onclose(() => onClose?.())
  await conn.start()
  return {
    joinRun: async (runId) => { await conn.invoke('JoinRun', runId, 0) },
    // Decisions and stop go through the secured REST routes (nonce, proof, caller and device checks), never through the hub.
    decide: async (_runId, approvalId, nonce, decision) => {
      const res = await post(baseUrl, `/api/v1/approvals/${encodeURIComponent(approvalId)}/decision`, { decision, nonce, proof: { method: 'tap' } })
      return res.ok
    },
    stop: async (runId) => { await post(baseUrl, `/api/v1/runs/${encodeURIComponent(runId)}/stop`, { reason: 'button' }) },
    close: () => conn.stop(),
  }
}
