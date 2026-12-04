// Speech through the browser's own engines: no key, no package. Both degrade quietly where the browser has no support.
import { createSpeechQueue, type SpeechEngine } from './speechQueue.ts'
import { pickVoice } from './pickVoice.ts'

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

type Recognition = { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start(): void }

export const canListen = (): boolean =>
  typeof window !== 'undefined' && !!((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition)

let activeRecognition: Recognition | null = null

/** Ends the current listening session (the person let go of the talk button). The pending listen() then resolves with what was heard. */
export function stopListening(): void {
  try { (activeRecognition as unknown as { stop(): void } | null)?.stop() } catch { /* already stopped */ }
}

/** Push-to-talk: starts on the tap, resolves with the transcript (or '' on silence or error). The microphone only ever starts from a user tap. */
export function listen(): Promise<string> {
  stopSpeaking() // speaking interrupts spoken replies: the user talking always wins
  const w = window as unknown as Record<string, new () => Recognition>
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  if (!Ctor) return Promise.resolve('')
  return new Promise((resolve) => {
    const r = new Ctor()
    let text = ''
    r.lang = navigator.language || 'en-US'
    r.interimResults = false
    r.onresult = (e) => { text = e.results[0]?.[0]?.transcript ?? '' }
    // A stale session ending must not clear a newer one.
    r.onerror = () => { if (activeRecognition === r) activeRecognition = null; resolve('') }
    r.onend = () => { if (activeRecognition === r) activeRecognition = null; resolve(text) }
    activeRecognition = r
    r.start()
  })
}
