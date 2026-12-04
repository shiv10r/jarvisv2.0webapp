import { authHeaders, getConversationId } from '../auth/session'

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

/** Starts a run (POST /api/v1/runs). Returns the run id. Errors carry the server's problem+json message. */
export async function createRun(baseUrl: string, text: string, fetchImpl: typeof fetch = fetch, mode: 'ask' | 'build' = 'ask'): Promise<string> {
  let res: Response
  try {
    res = await fetchImpl(`${baseUrl}/api/v1/runs`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'Idempotency-Key': crypto.randomUUID(), ...authHeaders() },
      body: JSON.stringify({ mode, input: { kind: 'text', text }, conversationId: getConversationId() }),
    })
  } catch {
    throw new ApiError(`Can't reach Jarvis at ${baseUrl}. Is the API running?`, 0)
  }
  if (res.status !== 202) {
    let detail = `Request failed (${res.status})`
    try { const p = await res.json(); detail = p.detail ?? p.title ?? detail } catch { /* keep the default */ }
    throw new ApiError(detail, res.status)
  }
  const body = await res.json()
  if (typeof body.runId !== 'string') throw new ApiError('Unexpected response from the server', 202)
  return body.runId
}
