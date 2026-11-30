import { authHeaders } from '../auth/session.ts'

export class TranscribeError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'TranscribeError'
    this.status = status
  }
}

/** Sends one recording to the API (POST /api/v1/voice/transcribe) and returns the text. Never throws on silence: the text is then ''. */
export async function transcribeAudio(baseUrl: string, audio: Blob, fetchImpl: typeof fetch = fetch): Promise<string> {
  let res: Response
  try {
    res = await fetchImpl(`${baseUrl}/api/v1/voice/transcribe`, {
      method: 'POST',
      headers: { 'content-type': audio.type || 'audio/webm', ...authHeaders() },
      body: audio,
    })
  } catch {
    throw new TranscribeError(`Can't reach Jarvis at ${baseUrl}.`, 0)
  }
  if (!res.ok) {
    let detail = `Speech to text failed (${res.status})`
    try { const p = await res.json(); detail = p.detail ?? p.title ?? detail } catch { /* keep the default */ }
    throw new TranscribeError(detail, res.status)
  }
  const body = await res.json().catch(() => ({}))
  return typeof body.text === 'string' ? body.text.trim() : ''
}
