import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { recordAndTranscribe, stopRecording } from './recorder.ts'
import { TranscribeError } from './transcribe.ts'

// A fake microphone and recorder, so the tap, tap, upload flow and every cleanup path can be checked without a browser.
type Track = { stopped: number; stop(): void }
let tracks: Track[] = []
let permissionGate: (() => void) | null = null
let getUserMediaCalls = 0
let recorders = 0
let recorderConstructorThrows = false

class FakeRecorder {
  state: 'inactive' | 'recording' = 'inactive'
  mimeType = 'audio/webm'
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  constructor(_stream: unknown) { if (recorderConstructorThrows) throw new Error('unsupported'); recorders++ }
  start() { this.state = 'recording' }
  stop() {
    this.state = 'inactive'
    this.ondataavailable?.({ data: new Blob([new Uint8Array(2000)], { type: 'audio/webm' }) })
    this.onstop?.()
  }
}

beforeEach(() => {
  tracks = []; permissionGate = null; getUserMediaCalls = 0; recorders = 0; recorderConstructorThrows = false
  const g = globalThis as Record<string, unknown>
  g.MediaRecorder = FakeRecorder
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      mediaDevices: {
        getUserMedia: async () => {
          getUserMediaCalls++
          if (permissionGate === null) { /* granted at once */ } else await new Promise<void>((resolve) => { const prev = permissionGate; permissionGate = () => { prev?.(); resolve() } })
          const t: Track = { stopped: 0, stop() { this.stopped++ } }
          tracks.push(t)
          return { getTracks: () => [t] }
        },
      },
    },
  })
  g.fetch = async () => new Response(JSON.stringify({ text: ' hello jarvis ' }), { status: 200, headers: { 'content-type': 'application/json' } })
})

const tick = () => new Promise((r) => setTimeout(r, 5))

test('tap to record, tap to stop: the first call returns the text, the second returns empty, and the microphone is released', async () => {
  const first = recordAndTranscribe('http://api')
  await tick()
  assert.equal(await recordAndTranscribe('http://api'), '', 'the second tap resolves empty')
  assert.equal(await first, 'hello jarvis')
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].stopped, 1, 'the microphone track was stopped exactly once')
})

test('a second tap while the permission prompt is open does not start a second recorder', async () => {
  permissionGate = () => {}
  const first = recordAndTranscribe('http://api')
  await tick()
  assert.equal(await recordAndTranscribe('http://api'), '', 'ignored')
  assert.equal(getUserMediaCalls, 1, 'only one microphone request')
  const release = permissionGate as unknown as () => void
  release() // the user taps Allow
  await tick()
  assert.equal(recorders, 1, 'only one recorder')
  await recordAndTranscribe('http://api') // stops it
  assert.equal(await first, 'hello jarvis')
  assert.equal(tracks[0].stopped, 1)
})

test('if the recorder cannot be created the microphone is released and the result is empty', async () => {
  recorderConstructorThrows = true
  assert.equal(await recordAndTranscribe('http://api'), '')
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].stopped, 1, 'the microphone was left on')
})

test('a server problem (no key on the API) is thrown as a TranscribeError so the screen can show it, and the microphone is released', async () => {
  ;(globalThis as Record<string, unknown>).fetch = async () => new Response(JSON.stringify({ detail: 'No GROQ_API_KEY is configured.' }), { status: 503, headers: { 'content-type': 'application/json' } })
  const first = recordAndTranscribe('http://api')
  await tick()
  await recordAndTranscribe('http://api')
  await assert.rejects(first, (e: unknown) => e instanceof TranscribeError && e.status === 503 && /GROQ_API_KEY/.test(e.message))
  assert.equal(tracks[0].stopped, 1)
})

test('a new recording can start after the previous one ended (no stuck state)', async () => {
  for (let i = 0; i < 2; i++) {
    const p = recordAndTranscribe('http://api')
    await tick()
    await recordAndTranscribe('http://api')
    assert.equal(await p, 'hello jarvis')
  }
  assert.equal(tracks.length, 2)
  assert.ok(tracks.every((t) => t.stopped === 1))
})

test('letting go while the microphone is still starting means nothing is recorded and the microphone is released', async () => {
  permissionGate = () => {}
  const pending = recordAndTranscribe('http://api')
  await tick()
  stopRecording() // the person let go before the browser finished starting the microphone
  const release = permissionGate as unknown as () => void
  release()
  assert.equal(await pending, '')
  assert.equal(recorders, 0, 'a recorder was started after the person let go')
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].stopped, 1, 'the microphone was left on')
  permissionGate = null // the microphone is allowed from now on
  const next = recordAndTranscribe('http://api') // the next press works normally
  await tick()
  stopRecording()
  assert.equal(await next, 'hello jarvis')
})

