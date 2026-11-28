import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import type { RunEvent } from '../run/runState'

export type Hub = {
  joinRun(runId: string): Promise<void>
  decide(runId: string, approvalId: string, nonce: string, decision: 'approve' | 'deny'): Promise<boolean>
  stop(runId: string): Promise<void>
  close(): Promise<void>
}
export type ConnectHub = (baseUrl: string, onEvent: (e: RunEvent) => void, onClose?: () => void) => Promise<Hub>

/** The live connection to /hubs/agent (SignalR). Events arrive as { type, seq, data } and are handed to onEvent. */
export const connectHub: ConnectHub = async (baseUrl, onEvent, onClose) => {
  const conn = new HubConnectionBuilder().withUrl(`${baseUrl}/hubs/agent`).withAutomaticReconnect().configureLogging(LogLevel.Warning).build()
  conn.on('event', (env: { type: string; seq: number; data: Record<string, unknown> }) => onEvent({ type: env.type, seq: env.seq, data: env.data }))
  conn.onclose(() => onClose?.())
  await conn.start()
  return {
    joinRun: async (runId) => { await conn.invoke('JoinRun', runId, 0) },
    decide: (runId, approvalId, nonce, decision) => conn.invoke<boolean>('Decide', runId, approvalId, nonce, decision),
    stop: async (runId) => { await conn.invoke('Stop', runId, 'button') },
    close: () => conn.stop(),
  }
}
