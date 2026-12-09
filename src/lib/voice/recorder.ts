import { stopSpeaking } from './browserSpeech.ts'
import { SpeechError } from './speechError.ts'
import { transcribeAudio } from './transcribe.ts'

/** True when this browser can record audio (microphone plus MediaRecorder). */
export const canRecord = (): boolean =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'

const MAX_MS = 60_000
const MIN_BYTES = 1_000 // anything smaller is a tap, not speech
let active: MediaRecorder | null = null
let cancelStart = false // set when the person lets go while the microphone is still starting
let starting = false // set before the first await: a second tap while the permission prompt is open must not start a second recorder

function releaseMicrophone(stream: MediaStream): void {
  stream.getTracks().forEach((t) => t.stop())
}

/**
 * Push-to-talk through the server, for browsers without built-in speech recognition: the first tap starts recording, the next tap (or 60 s)
 * stops it, the recording is sent to the API and the text comes back. The microphone only ever starts from a tap and is ALWAYS released:
 * when recording ends, when setup fails, and when the upload fails. A second tap resolves with '' because the first call returns the text.
 * Upload problems (no key on the server, a rate limit, a recording that is too large) are thrown as a TranscribeError so the screen can say so.
 */
export async function recordAndTranscribe(baseUrl: string): Promise<string> {
  if (active) { active.stop(); return '' }
  if (starting) return ''
  starting = true
  cancelStart = false
  let stream: MediaStream | null = null
  try {
    stopSpeaking() // the user talking always wins over Jarvis talking
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) }
    catch (e) { throw new SpeechError((e as { name?: string })?.name === 'NotFoundError' ? 'audio-capture' : 'not-allowed') } // permission denied or no microphone
    if (cancelStart) return '' // the person let go while the microphone was still starting: record nothing (the finally below releases it)

    const rec = new MediaRecorder(stream)
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data) }
    const stopped = new Promise<void>((resolve) => { rec.onstop = () => resolve() })
    active = rec
    starting = false
    const timer = setTimeout(() => { if (rec.state !== 'inactive') rec.stop() }, MAX_MS)
    try {
      rec.start()
      await stopped
    } finally { clearTimeout(timer) }

    const mime = rec.mimeType || 'audio/webm'
    releaseMicrophone(stream)
    stream = null
    const blob = new Blob(chunks, { type: mime })
    if (blob.size < MIN_BYTES) return ''
    return await transcribeAudio(baseUrl, blob)
  } catch (e) {
    if (e instanceof Error && (e.name === 'TranscribeError' || e.name === 'SpeechError')) throw e
    return '' // the recorder itself failed (unsupported format, device vanished): nothing to say, the mic is released below
  } finally {
    if (stream) releaseMicrophone(stream) // setup failed before recording ended: never leave the microphone on
    active = null
    starting = false
  }
}

/** Ends a recording in progress (the person let go of the talk button). The pending recordAndTranscribe() then sends what was recorded. */
export function stopRecording(): void {
  if (starting) cancelStart = true
  if (active && active.state !== 'inactive') active.stop()
}
