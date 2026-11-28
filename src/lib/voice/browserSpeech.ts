// Speech through the browser's own engines: no key, no package. Both degrade quietly where the browser has no support.

export function speak(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text))
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

type Recognition = { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start(): void }

export const canListen = (): boolean =>
  typeof window !== 'undefined' && !!((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition)

/** Push-to-talk: starts on the tap, resolves with the transcript (or '' on silence or error). The microphone only ever starts from a user tap. */
export function listen(): Promise<string> {
  const w = window as unknown as Record<string, new () => Recognition>
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  if (!Ctor) return Promise.resolve('')
  return new Promise((resolve) => {
    const r = new Ctor()
    let text = ''
    r.lang = navigator.language || 'en-US'
    r.interimResults = false
    r.onresult = (e) => { text = e.results[0]?.[0]?.transcript ?? '' }
    r.onerror = () => resolve('')
    r.onend = () => resolve(text)
    r.start()
  })
}
