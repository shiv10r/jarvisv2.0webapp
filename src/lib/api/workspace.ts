import { ApiError } from './client'
import { authHeaders } from '../auth/session'

export type WorkspaceEntry = { path: string; kind: 'file' | 'dir'; size?: number }
export type WorkspaceFile = { path: string; text?: string; truncated?: boolean; binary: boolean }

async function get(baseUrl: string, path: string, fetchImpl: typeof fetch): Promise<unknown> {
  let res: Response
  try { res = await fetchImpl(`${baseUrl}${path}`, { headers: authHeaders() }) }
  catch { throw new ApiError(`Can't reach Jarvis at ${baseUrl}. Is the API running?`, 0) }
  if (res.status === 401) throw new ApiError('Sign in with your owner token to see the project.', 401)
  if (res.status === 404) throw new ApiError('That file is not there any more.', 404)
  if (!res.ok) throw new ApiError(`Could not load the project (${res.status}).`, res.status)
  try { return await res.json() } catch { throw new ApiError('Unexpected response from the server', res.status) }
}

/** GET /api/v1/workspace/files: the project's files and folders (never secrets or dependency folders). */
export async function listFiles(baseUrl: string, fetchImpl: typeof fetch = fetch): Promise<WorkspaceEntry[]> {
  const body = (await get(baseUrl, '/api/v1/workspace/files', fetchImpl)) as { items?: unknown }
  if (!Array.isArray(body.items)) throw new ApiError('Unexpected response from the server', 200)
  return body.items.filter((i): i is WorkspaceEntry => !!i && typeof i === 'object' && typeof (i as WorkspaceEntry).path === 'string' && ((i as WorkspaceEntry).kind === 'file' || (i as WorkspaceEntry).kind === 'dir'))
}

/** GET /api/v1/workspace/file?path=: one text file (cut at 200 KB; binary files come back flagged, without content). */
export async function readFile(baseUrl: string, path: string, fetchImpl: typeof fetch = fetch): Promise<WorkspaceFile> {
  const body = (await get(baseUrl, `/api/v1/workspace/file?path=${encodeURIComponent(path)}`, fetchImpl)) as Partial<WorkspaceFile>
  if (typeof body.path !== 'string') throw new ApiError('Unexpected response from the server', 200)
  return { path: body.path, text: typeof body.text === 'string' ? body.text : undefined, truncated: !!body.truncated, binary: !!body.binary }
}
