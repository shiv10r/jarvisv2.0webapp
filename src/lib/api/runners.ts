import { ApiError } from './client'
import { authHeaders } from '../auth/session'

export type Runner = { id: string; name: string; os: string; online: boolean; lastSeenAt?: string | null; sandbox: string }
export type PairingCode = { code: string; expiresAt: string }

async function call(baseUrl: string, path: string, init: RequestInit, fetchImpl: typeof fetch): Promise<Response> {
  let res: Response
  try { res = await fetchImpl(`${baseUrl}${path}`, { ...init, headers: { ...(init.headers as Record<string, string> | undefined), ...authHeaders() } }) }
  catch { throw new ApiError(`Can't reach Jarvis at ${baseUrl}. Is the API running?`, 0) }
  if (res.ok) return res
  let detail = `Request failed (${res.status})`
  if (res.status === 401) detail = 'Sign in with your owner token to do this.'
  else if (res.status === 429) detail = 'Too many tries. Wait a little and try again.'
  else { try { const p = await res.json(); if (typeof p.detail === 'string') detail = p.detail } catch { /* keep the default */ } }
  throw new ApiError(detail, res.status)
}

/** GET /api/v1/runners: the computers paired with this Jarvis. */
export async function listRunners(baseUrl: string, fetchImpl: typeof fetch = fetch): Promise<Runner[]> {
  const res = await call(baseUrl, '/api/v1/runners', {}, fetchImpl)
  let body: { items?: unknown } | null = null
  try { body = await res.json() } catch { /* handled below */ }
  if (!body || !Array.isArray(body.items)) throw new ApiError('Unexpected response from the server', res.status)
  return body.items.filter((r): r is Runner => !!r && typeof r === 'object' && typeof (r as Runner).id === 'string')
}

/** POST /api/v1/runners/pairing-codes: a one-time 6 digit code the runner types in within 10 minutes. */
export async function createPairingCode(baseUrl: string, fetchImpl: typeof fetch = fetch): Promise<PairingCode> {
  const res = await call(baseUrl, '/api/v1/runners/pairing-codes', { method: 'POST' }, fetchImpl)
  let body: Partial<PairingCode> | null = null
  try { body = await res.json() } catch { /* handled below */ }
  if (!body || typeof body.code !== 'string' || typeof body.expiresAt !== 'string') throw new ApiError('Unexpected response from the server', res.status)
  return { code: body.code, expiresAt: body.expiresAt }
}

/** DELETE /api/v1/runners/{id}: forgets a runner. Its token stops working. */
export async function revokeRunner(baseUrl: string, id: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  await call(baseUrl, `/api/v1/runners/${encodeURIComponent(id)}`, { method: 'DELETE' }, fetchImpl)
}
