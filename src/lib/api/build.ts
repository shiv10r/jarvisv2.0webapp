// Continue a failed build, and undo one file change.
import { authHeaders } from '../auth/session'
import { ApiError } from './client'

const headers = () => ({ 'content-type': 'application/json', 'Idempotency-Key': crypto.randomUUID(), ...authHeaders() })

async function detail(res: Response): Promise<string> {
  try { const p = await res.json(); return p.detail ?? p.title ?? `Request failed (${res.status})` } catch { return `Request failed (${res.status})` }
}

/** POST /runs/{id}/retry. Returns the new run id. */
export async function retryRun(baseUrl: string, runId: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await fetchImpl(`${baseUrl}/api/v1/runs/${encodeURIComponent(runId)}/retry`, { method: 'POST', headers: headers() })
  if (res.status !== 202) throw new ApiError(await detail(res), res.status)
  const body = await res.json()
  if (typeof body.runId !== 'string') throw new ApiError('Unexpected response from the server', 202)
  return body.runId
}

/** POST /runs/{id}/undo. Returns null when undone, otherwise the server's reason. */
export async function undoStep(baseUrl: string, runId: string, stepId: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  const res = await fetchImpl(`${baseUrl}/api/v1/runs/${encodeURIComponent(runId)}/undo`, { method: 'POST', headers: headers(), body: JSON.stringify({ stepId }) })
  return res.status === 202 ? null : detail(res)
}
