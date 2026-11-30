import { stopSpeaking } from './browserSpeech.ts'
import { transcribeAudio } from './transcribe.ts'

/** True when this browser can record audio (microphone plus MediaRecorder). */
export const canRecord = (): boolean =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'

const MAX_MS = 15_000
const MIN_BYTES = 1_000 // anything smaller is a tap, not speech
let active: MediaRecorder | null = null

/**
 * Push-to-talk through the server, for browsers without built-in speech recognition: the first tap starts recording, the next tap (or 15 s)
 * stops it, the recording is sent to the API and the text comes back. The microphone only ever starts from a tap and is released the moment
 * recording ends. A second tap resolves with '' because the first call is the one that returns the text.
 */
export async function recordAndTranscribe(baseUrl: string): Promise<string> {
  if (active) { active.stop(); return '' }
  stopSpeaking() // the user talking always wins over Jarvis talking
  let stream: MediaStream
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { return '' } // permission denied or no microphone

  const rec = new MediaRecorder(stream)
  active = rec
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data) }
  const stopped = new Promise<void>((resolve) => { rec.onstop = () => resolve() })
  const timer = setTimeout(() => { if (rec.state !== 'inactive') rec.stop() }, MAX_MS)
  rec.start()
  await stopped
  clearTimeout(timer)
  active = null
  stream.getTracks().forEach((t) => t.stop()) // release the microphone

  const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
  if (blob.size < MIN_BYTES) return ''
  try { return await transcribeAudio(baseUrl, blob) } catch (e) { console.warn('speech to text failed:', e instanceof Error ? e.message : e); return '' }
}
