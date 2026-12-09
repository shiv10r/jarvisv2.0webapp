import { SpeechError } from './speechError.ts'

export type TalkDeps = {
  /** The browser's own speech recognition. Rejects with a SpeechError when it fails with nothing heard. */
  listen: () => Promise<string>
  /** Records the microphone and sends it to the server for transcription; ends when stopRecording() is called. */
  record: () => Promise<string>
  stopListening: () => void
  stopRecording: () => void
  canRecord: boolean
}

// Failures of the browser's engine (its cloud service, its language support, its own instability). The microphone itself is fine,
// so the press can continue as a recording. A blocked or missing microphone cannot be worked around, so those are reported.
const FALLBACK = new Set(['network', 'service-not-allowed', 'language-not-supported', 'unstable'])

/**
 * One press of the talk button. The browser's engine is tried first; if it fails while the button is still held, the same press
 * carries on as a recording sent to the server, so "Listening" stays up until the person lets go.
 */
export function createTalk(deps: TalkDeps) {
  let held = false
  return {
    async start(): Promise<string> {
      held = true
      try {
        return await deps.listen()
      } catch (e) {
        if (!held) { if (e instanceof SpeechError) throw e; return '' } // they already let go: nothing new starts, but the reason is still told
        if (e instanceof SpeechError && FALLBACK.has(e.code) && deps.canRecord) return deps.record()
        throw e
      }
    },
    stop(): void {
      held = false
      deps.stopListening()
      deps.stopRecording()
    },
  }
}
