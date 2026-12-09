import { authHeaders } from '../../lib/auth/session'

export type Note = { id: string; text: string; at: string }

async function failed(res: Response): Promise<Error> {
  let detail = `Request failed (${res.status})`
  try {
    const body = await res.json() as { detail?: unknown; title?: unknown }
    if (typeof body?.detail === 'string') detail = body.detail
    else if (typeof body?.title === 'string') detail = body.title
  } catch { /* keep the default */ }
  return new Error(detail)
}

/** GET /api/v1/memory: the notes Jarvis was asked to remember. */
export async function getNotes(baseUrl: string, fetchImpl: typeof fetch = fetch): Promise<Note[]> {
  let res: Response
  try { res = await fetchImpl(`${baseUrl}/api/v1/memory`, { headers: authHeaders() }) }
  catch { throw new Error(`Can't reach Jarvis at ${baseUrl}. Is the API running?`) }
  if (res.status !== 200) throw await failed(res)
  const body = await res.json() as { items?: unknown }
  if (!body || !Array.isArray(body.items)) throw new Error('Unexpected response from the server')
  return body.items.filter((n): n is Note =>
    !!n && typeof n === 'object'
    && typeof (n as Note).id === 'string'
    && typeof (n as Note).text === 'string'
    && typeof (n as Note).at === 'string')
}

/** DELETE /api/v1/memory/{id}: forgets one note. A 204 means it is gone. */
export async function deleteNote(baseUrl: string, id: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  let res: Response
  try { res = await fetchImpl(`${baseUrl}/api/v1/memory/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeaders() }) }
  catch { throw new Error(`Can't reach Jarvis at ${baseUrl}. Is the API running?`) }
  if (res.status !== 204) throw await failed(res)
}
