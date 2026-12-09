import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { browserEngine, speak, stopSpeaking, canListen, listen, stopListening } from './browserSpeech.ts'

type Utterance = { text: string; onend: (() => void) | null; onerror: (() => void) | null }
type Synth = { spoken: Utterance[]; cancelled: number; speak(u: Utterance): void; cancel(): void; getVoices(): Array<{ name: string; lang: string; localService: boolean }> }

let synth: Synth
let recognitionInstances: FakeRecognition[] = []
let originalNavigator: PropertyDescriptor | undefined

class FakeUtterance {
  text: string
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(text: string) { this.text = text }
}

class FakeRecognition {
  lang = ''
  interimResults = true
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null = null
  onerror: (() => void) | null = null
  onend: (() => void) | null = null
  constructor() { recognitionInstances.push(this) }
  start(): void {}
  stop(): void {}
}

beforeEach(() => {
  synth = { spoken: [], cancelled: 0, speak(u) { this.spoken.push(u) }, cancel() { this.cancelled++ }, getVoices: () => [{ name: 'Test Voice', lang: 'en-GB', localService: true }] }
  recognitionInstances = []
  ;(globalThis as Record<string, unknown>).window = { speechSynthesis: synth }
  ;(globalThis as Record<string, unknown>).SpeechSynthesisUtterance = FakeUtterance
  originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { language: 'en-GB' } })
  stopSpeaking()
})

afterEach(() => {
  delete (globalThis as Record<string, unknown>).window
  delete (globalThis as Record<string, unknown>).SpeechSynthesisUtterance
  if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
})

test('the browser voice speaks an utterance and reports the end', () => {
  let ended = 0
  browserEngine.speak('Hello there.', () => ended++)
  assert.equal(synth.spoken[0].text, 'Hello there.')
  synth.spoken[0].onend?.()
  assert.equal(ended, 1)
})

test('a failed utterance still reports the end so the queue is not stalled', () => {
  let ended = 0
  browserEngine.speak('Broken.', () => ended++)
  synth.spoken[0].onerror?.()
  assert.equal(ended, 1)
})

test('without speech support it ends at once and cancel is harmless', () => {
  ;(globalThis as Record<string, unknown>).window = {}
  let ended = 0
  browserEngine.speak('Quiet.', () => ended++)
  browserEngine.cancel()
  assert.equal(ended, 1)
})

test('speak queues sentences in order and stop cuts off the rest', () => {
  speak('One. Two.')
  assert.deepEqual(synth.spoken.map((u) => u.text), ['One.'])
  synth.spoken[0].onend?.()
  assert.deepEqual(synth.spoken.map((u) => u.text), ['One.', 'Two.'])
  const before = synth.cancelled
  stopSpeaking()
  assert.ok(synth.cancelled > before)
  assert.equal(synth.spoken.length, 2)
})

test('listen resolves with the transcript and canListen sees the engine', async () => {
  ;(globalThis as Record<string, unknown>).window = { speechSynthesis: synth, SpeechRecognition: FakeRecognition }
  assert.equal(canListen(), true)
  const pending = listen()
  const r = recognitionInstances[0]
  assert.equal(r.lang, 'en-GB')
  r.onresult?.({ results: [[{ transcript: 'hello jarvis' }]] })
  stopListening() // the person lets go; the browser then ends the session
  r.onend?.()
  assert.equal(await pending, 'hello jarvis')
})

test('listen is empty when unsupported, and says why when the engine fails', async () => {
  assert.equal(await listen(), '')
  ;(globalThis as Record<string, unknown>).window = { speechSynthesis: synth, SpeechRecognition: FakeRecognition }
  const pending = listen()
  recognitionInstances[0].onerror?.()
  await assert.rejects(pending, (e: Error) => e.name === 'SpeechError')
})
