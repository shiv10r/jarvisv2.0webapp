import type { SpeechEngine } from './speechQueue.ts'

/** Plays one audio clip and says when it ended. `onFail` runs when the browser refuses to play it (for example autoplay rules). */
export type AudioPlayer = {
  play(audio: Blob, onEnd: () => void, onFail: () => void): void
  stop(): void
}

type Options = {
  baseUrl: string
  player: AudioPlayer
  /** Speaks a sentence when the server voice cannot (no key, demo mode, an error). Normally the browser's own voice. */
  fallback: SpeechEngine
  headers?: () => Record<string, string>
  fetchImpl?: typeof fetch
}

/**
 * A speech engine that asks the Jarvis API for a natural voice (POST /api/v1/voice/speak) one sentence at a time.
 * The next sentence is fetched while the current one plays, so there is no gap between sentences.
 * If the server has no voice (503), has no such route (404/405, an older API), or refuses this caller (401/403), it is not asked again this session and the fallback voice speaks.
 * A single failed sentence is spoken by the fallback and the server voice is tried again for the next one.
 */
export function createServerSpeechEngine(o: Options): SpeechEngine {
  const doFetch = o.fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  let unavailable = false
  let run = 0
  let cache = new Map<string, Promise<Blob | null>>()

  const load = (text: string): Promise<Blob | null> => {
    const hit = cache.get(text)
    if (hit) return hit
    const p = (async (): Promise<Blob | null> => {
      try {
        const res = await doFetch(`${o.baseUrl}/api/v1/voice/speak`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(o.headers?.() ?? {}) },
          body: JSON.stringify({ text }),
        })
        if (res.status === 503 || res.status === 401 || res.status === 403 || res.status === 404 || res.status === 405) { unavailable = true; return null }
        if (!res.ok) return null
        const blob = await res.blob()
        return blob.size > 0 ? blob : null
      } catch {
        return null
      }
    })()
    cache.set(text, p)
    return p
  }

  return {
    speak(text, onEnd) {
      if (unavailable) { o.fallback.speak(text, onEnd); return }
      const mine = run
      void load(text).then((blob) => {
        if (mine !== run) return // cancelled while the audio was loading
        cache.delete(text)
        if (!blob) { o.fallback.speak(text, onEnd); return }
        o.player.play(blob, () => { if (mine === run) onEnd() }, () => { if (mine === run) o.fallback.speak(text, onEnd) })
      })
    },
    preload(text) {
      if (!unavailable) void load(text)
    },
    cancel() {
      run++
      cache = new Map()
      o.player.stop()
      o.fallback.cancel()
    },
  }
}
