import { test, beforeEach, afterEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { listen, stopListening } from './browserSpeech.ts'

// The browser ends a recognition session by itself at the first pause. While the person is still holding the button (or has not tapped
// again), that must not end what they are saying.
type Result = { results: Array<Array<{ transcript: string }>> }
let sessions: Fake[] = []
let originalNavigator: PropertyDescriptor | undefined

class Fake {
  lang = ''
  continuous = false
  interimResults = true
  onresult: ((e: Result) => void) | null = null
  onerror: ((e?: { error: string }) => void) | null = null
  onend: (() => void) | null = null
  started = 0
  stopped = 0
  constructor() { sessions.push(this) }
  start(): void { this.started++ }
  stop(): void { this.stopped++ }
  hear(...phrases: string[]): void { this.onresult?.({ results: phrases.map((transcript) => [{ transcript }]) }) }
}

beforeEach(() => {
  sessions = []
  ;(globalThis as Record<string, unknown>).window = { SpeechRecognition: Fake }
  originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { language: 'en-GB' } })
})
afterEach(() => {
  mock.timers.reset()
  delete (globalThis as Record<string, unknown>).window
  if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
})

const pending = async (p: Promise<string>) => Promise.race([p.then(() => false), Promise.resolve().then(() => true)])

test('keeps listening through pauses and joins everything that was said', async () => {
  const heard = listen()
  assert.equal(sessions[0].continuous, true)
  sessions[0].hear('make a page')
  sessions[0].onend?.() // the browser gave up at a pause
  assert.equal(await pending(heard), true, 'it ended while the person was still talking')
  assert.equal(sessions.length, 2)
  assert.equal(sessions[1].started, 1)
  sessions[1].hear('with a contact form', 'and a map')
  stopListening() // the person lets go
  assert.equal(sessions[1].stopped, 1)
  sessions[1].onend?.()
  assert.equal(await heard, 'make a page with a contact form and a map')
  assert.equal(sessions.length, 2, 'it started again after the person let go')
})

test('silence is not an error: it waits for the person', async () => {
  const heard = listen()
  sessions[0].onerror?.({ error: 'no-speech' })
  sessions[0].onend?.()
  sessions[1].hear('hello')
  stopListening()
  sessions[1].onend?.()
  assert.equal(await heard, 'hello')
})

test('a failure after something was heard still returns what was heard', async () => {
  for (const error of ['not-allowed', 'service-not-allowed', 'audio-capture', 'network']) {
    sessions = []
    const heard = listen()
    sessions[0].hear('first part')
    sessions[0].onerror?.({ error })
    sessions[0].onend?.()
    assert.equal(await heard, 'first part', error)
    assert.equal(sessions.length, 1, error + ': it tried again')
  }
})

test('a failure with nothing heard says what failed, so the screen can tell the person', async () => {
  for (const error of ['not-allowed', 'service-not-allowed', 'audio-capture', 'network']) {
    sessions = []
    const heard = listen()
    sessions[0].onerror?.({ error })
    sessions[0].onend?.()
    await assert.rejects(heard, (e: Error & { code?: string }) => e.name === 'SpeechError' && e.code === error, error)
  }
})

test('the microphone is never left on: it stops by itself after a minute', async () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const heard = listen()
  sessions[0].hear('still talking')
  mock.timers.tick(60_000)
  assert.equal(sessions[0].stopped, 1)
  sessions[0].onend?.()
  assert.equal(await heard, 'still talking')
  assert.equal(sessions.length, 1)
})

test('an engine that ends instantly over and over is given up on, with a reason', async () => {
  const heard = listen()
  for (let i = 0; i < 20 && sessions[i]; i++) sessions[i].onend?.()
  await assert.rejects(heard, (e: Error & { code?: string }) => e.code === 'unstable')
  assert.ok(sessions.length <= 6, 'restarted ' + sessions.length + ' times')
})
