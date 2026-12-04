import { afterEach, expect, it, vi } from 'vitest'

// The browser fills in its voice list late. The first sentence must still get the best voice, not the default robotic one.
function fakeSpeech(initial: Array<{ name: string; lang: string; localService: boolean }>) {
  const listeners: Array<() => void> = []
  let voices = initial
  const spoken: Array<{ text: string; voice?: { name: string } }> = []
  class Utterance { text: string; voice?: { name: string }; lang = ''; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(t: string) { this.text = t } }
  Object.assign(globalThis, {
    SpeechSynthesisUtterance: Utterance,
    window: Object.assign(globalThis.window ?? globalThis, {
      speechSynthesis: {
        getVoices: () => voices,
        addEventListener: (_: string, fn: () => void) => listeners.push(fn),
        speak: (u: Utterance) => { spoken.push({ text: u.text, voice: u.voice }); u.onend?.() },
        cancel: () => {},
      },
    }),
  })
  return { spoken, load: (v: typeof initial) => { voices = v; listeners.forEach((f) => f()) } }
}

afterEach(() => { vi.useRealTimers(); vi.resetModules() })

it('uses the natural voice even when the list is empty at the first sentence and arrives a moment later', async () => {
  vi.useFakeTimers()
  const fake = fakeSpeech([])
  const { browserEngine, voiceInUse } = await import('./browserSpeech')
  const done = vi.fn()
  browserEngine.speak('Hello there.', done)
  fake.load([{ name: 'Microsoft David Desktop', lang: 'en-US', localService: true }, { name: 'Microsoft Aria Online (Natural) - English', lang: 'en-US', localService: false }])
  await vi.advanceTimersByTimeAsync(600)
  expect(fake.spoken[0].voice?.name).toContain('Aria')
  expect(voiceInUse()).toContain('Aria')
  expect(done).toHaveBeenCalled()
})

it('speaks at once with the best voice when the list is already there', async () => {
  const fake = fakeSpeech([{ name: 'Google US English', lang: 'en-US', localService: false }, { name: 'Microsoft Zira Desktop', lang: 'en-US', localService: true }])
  const { browserEngine } = await import('./browserSpeech')
  browserEngine.speak('Hi.', () => {})
  expect(fake.spoken[0].voice?.name).toBe('Google US English')
})

it('a browser with no voices at all still finishes the sentence instead of hanging', async () => {
  vi.useFakeTimers()
  const fake = fakeSpeech([])
  const { browserEngine } = await import('./browserSpeech')
  const done = vi.fn()
  browserEngine.speak('Hello.', done)
  await vi.advanceTimersByTimeAsync(600)
  expect(fake.spoken.length).toBe(1)
  expect(done).toHaveBeenCalled()
})
