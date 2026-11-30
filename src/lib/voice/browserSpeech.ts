// Speech through the browser's own engines: no key, no package. Both degrade quietly where the browser has no support.
import { createSpeechQueue } from './speechQueue.ts'

const hasSpeech = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window

// A reply is spoken a sentence at a time through this queue, so Stop and the mic can cut it off immediately.
const queue = createSpeechQueue({
  speak(text, onEnd) {
    if (!hasSpeech()) { onEnd(); return }
    const u = new SpeechSynthesisUtterance(text)
    u.onend = onEnd
    u.onerror = onEnd // a failed sentence must not stall the rest
    window.speechSynthesis.speak(u)
  },
  cancel() { if (hasSpeech()) window.speechSynthesis.cancel() },
})

export function speak(text: string): void {
  if (!hasSpeech() || !text) return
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
    r.onerror = () => { activeRecognition = null; resolve('') }
    r.onend = () => { activeRecognition = null; resolve(text) }
    activeRecognition = r
    r.start()
  })
}
