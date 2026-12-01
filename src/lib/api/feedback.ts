import { ApiError } from './client'
import { authHeaders } from '../auth/session'

export type Rating = 'good' | 'bad'

/** POST /api/v1/runs/{id}/feedback: tells Jarvis whether a run did what was wanted. The note is kept short; the server also removes any pasted secret. */
export async function sendFeedback(baseUrl: string, runId: string, rating: Rating, note = '', fetchImpl: typeof fetch = fetch): Promise<void> {
  let res: Response
  try {
    res = await fetchImpl(`${baseUrl}/api/v1/runs/${encodeURIComponent(runId)}/feedback`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ rating, note: note.trim().slice(0, 500) }),
    })
  } catch {
    throw new ApiError(`Can't reach Jarvis at ${baseUrl}. Is the API running?`, 0)
  }
  if (res.status === 401) throw new ApiError('Sign in with your owner token to send feedback.', 401)
  if (res.status !== 202) throw new ApiError(`Could not save that (${res.status}).`, res.status)
}
