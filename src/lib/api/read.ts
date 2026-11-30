import { ApiError } from './client'
import { authHeaders } from '../auth/session'

export type RunSummary = { id: string; status: string; title: string; createdAt: string; endedAt?: string | null }
export type AuditRow = { id: string; at: string; kind: string; tool?: string | null; tier?: string | null; decision?: string | null; summary: string }
export type Page<T> = { items: T[]; nextCursor: string | null }

async function getPage<T>(baseUrl: string, path: string, fetchImpl: typeof fetch): Promise<Page<T>> {
  let res: Response
  try { res = await fetchImpl(`${baseUrl}${path}`, { headers: authHeaders() }) }
  catch { throw new ApiError(`Can't reach Jarvis at ${baseUrl}. Is the API running?`, 0) }
  if (!res.ok) throw new ApiError(res.status === 401 ? 'Sign in with your owner token to see this.' : `Request failed (${res.status})`, res.status)
  let body: { items?: unknown; nextCursor?: unknown } | null = null
  try { body = await res.json() } catch { /* handled below */ }
  if (!body || !Array.isArray(body.items)) throw new ApiError('Unexpected response from the server', res.status)
  return { items: (body.items as unknown[]).filter((x): x is T => !!x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string'), nextCursor: typeof body.nextCursor === 'string' ? body.nextCursor : null }
}

const q = (limit: number, cursor?: string | null) => `limit=${Math.min(100, Math.max(1, Math.floor(limit)))}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`

/** GET /api/v1/runs: the owner's past runs, newest page first. */
export const listRuns = (baseUrl: string, limit = 50, cursor?: string | null, fetchImpl: typeof fetch = fetch) =>
  getPage<RunSummary>(baseUrl, `/api/v1/runs?${q(limit, cursor)}`, fetchImpl)

/** GET /api/v1/audit: what Jarvis did and what was allowed or blocked. */
export const listAudit = (baseUrl: string, limit = 50, cursor?: string | null, fetchImpl: typeof fetch = fetch) =>
  getPage<AuditRow>(baseUrl, `/api/v1/audit?${q(limit, cursor)}`, fetchImpl)
