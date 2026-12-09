// Speech through the browser's own engines: no key, no package. Both degrade quietly where the browser has no support.
import { createSpeechQueue, type SpeechEngine } from './speechQueue.ts'
import { pickVoice } from './pickVoice.ts'
import { SpeechError } from './speechError.ts'

const hasSpeech = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window

// Browsers fill in their list of voices late: the first getVoices() call is often an EMPTY list, which used to mean "use the default (robotic) voice" for the first answer.
// So the list is kept up to date from the "voiceschanged" event, and if it is still empty when something must be said, one short wait is made before giving up.
let voices: SpeechSynthesisVoice[] = []
let chosenName = ''
const refreshVoices = (): void => { if (hasSpeech()) voices = window.speechSynthesis.getVoices() }
if (hasSpeech()) {
  refreshVoices()
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices)
}

/** The name of the voice used for the last sentence ("" before anything was said): shown in Settings so a robotic voice can be diagnosed. */
export const voiceInUse = (): string => chosenName || 'browser default'

function sayWithBestVoice(text: string, onEnd: () => void, waited: boolean): void {
  if (voices.length === 0) refreshVoices()
  if (voices.length === 0 && !waited) { setTimeout(() => sayWithBestVoice(text, onEnd, true), 500); return }
  const u = new SpeechSynthesisUtterance(text)
  const lang = (typeof navigator !== 'undefined' && navigator.language) || 'en-US'
  const voice = pickVoice(voices, lang) // the most natural voice this browser has (free)
  if (voice) { u.voice = voice; u.lang = voice.lang; chosenName = voice.name }
  u.onend = onEnd
  u.onerror = onEnd // a failed sentence must not stall the rest
  window.speechSynthesis.speak(u)
}

/** The browser's own voice: always there as a fallback, no key needed. */
export const browserEngine: SpeechEngine = {
  speak(text, onEnd) {
    if (!hasSpeech()) { onEnd(); return }
    sayWithBestVoice(text, onEnd, false)
  },
  cancel() { if (hasSpeech()) window.speechSynthesis.cancel() },
}

// The voice in use. The app can swap in the server voice (setSpeechEngine); the browser voice is the default.
let current: SpeechEngine = browserEngine

// A reply is spoken a sentence at a time through this queue, so Stop and the mic can cut it off immediately.
const queue = createSpeechQueue({
  speak: (text, onEnd) => current.speak(text, onEnd),
  cancel: () => current.cancel(),
  preload: (text) => current.preload?.(text),
})

/** Uses another voice from now on (null goes back to the browser voice). Anything being said is stopped first. */
export function setSpeechEngine(engine: SpeechEngine | null): void {
  queue.stop()
  current = engine ?? browserEngine
}

export function speak(text: string): void {
  if (!text) return
  queue.say(text)
}

export function stopSpeaking(): void {
  queue.stop()
}

type Recognition = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e?: { error?: string }) => void) | null; onend: (() => void) | null; start(): void; stop(): void }

export const canListen = (): boolean =>
  typeof window !== 'undefined' && !!((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition)

const MAX_LISTEN_MS = 60_000 // the microphone is never left on
const MIN_SESSION_MS = 300
const MAX_INSTANT_ENDS = 4 // an engine that ends at once, again and again, is broken: stop trying
const WAITABLE = new Set(['no-speech', 'aborted']) // silence, or the browser cutting its own session: keep listening

let finishActive: (() => void) | null = null

/** Ends the current listening session (the person let go of the talk button). The pending listen() then resolves with what was heard. */
export function stopListening(): void {
  finishActive?.()
}

/**
 * Push-to-talk: starts on the tap and keeps listening until stopListening() (release or second tap), resolving with everything said
 * ('' on silence or error). A browser ends a recognition session by itself at the first pause, so a new one is started while the person
 * is still talking. The microphone only ever starts from a user tap.
 */
export function listen(): Promise<string> {
  stopSpeaking() // speaking interrupts spoken replies: the user talking always wins
  const w = window as unknown as Record<string, new () => Recognition>
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  if (!Ctor) return Promise.resolve('')
  finishActive?.() // one microphone: an older session ends first
  return new Promise((resolve, reject) => {
    const said: string[] = []
    let current: Recognition
    let released = false
    let done = false
    let instantEnds = 0

    const finish = (): void => {
      released = true
      try { current.stop() } catch { end() /* already stopped: nothing more will arrive */ }
    }
    // Ends the press. Whatever was heard is kept; a failure with nothing heard is reported with its reason instead of staying silent.
    const end = (failure?: string): void => {
      if (done) return
      done = true
      clearTimeout(limit)
      if (finishActive === finish) finishActive = null // a stale session ending must not clear a newer one
      const text = said.join(' ').trim()
      if (failure && !text) reject(new SpeechError(failure))
      else resolve(text)
    }
    const limit = setTimeout(finish, MAX_LISTEN_MS)

    const begin = (): void => {
      const r = new Ctor()
      const startedAt = Date.now()
      let part = ''
      r.lang = navigator.language || 'en-US'
      r.continuous = true
      r.interimResults = false
      // The list holds every phrase of this session so far, so it replaces what this session said before.
      r.onresult = (e) => { part = Array.from(e.results, (alternatives) => alternatives[0]?.transcript?.trim() ?? '').filter(Boolean).join(' ') }
      const keep = (): void => { if (part) said.push(part); part = '' }
      r.onerror = (e) => { const code = e?.error ?? 'unknown'; if (!WAITABLE.has(code)) { keep(); end(code) } }
      r.onend = () => {
        keep()
        instantEnds = Date.now() - startedAt < MIN_SESSION_MS ? instantEnds + 1 : 0
        if (done || released) { end(); return }
        if (instantEnds > MAX_INSTANT_ENDS) { end('unstable'); return }
        try { begin() } catch { end() }
      }
      current = r
      r.start()
    }

    finishActive = finish
    try { begin() } catch { end() }
  })
}
