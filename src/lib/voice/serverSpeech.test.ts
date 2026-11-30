import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServerSpeechEngine, type AudioPlayer } from './serverSpeech.ts'
import { createSpeechQueue, type SpeechEngine } from './speechQueue.ts'

const tick = () => new Promise((r) => setTimeout(r, 0))

function setup(responses: Array<{ status: number; body?: string } | 'throw'>) {
  const requests: Array<{ url: string; body: string; headers: Record<string, string> }> = []
  let i = 0
  const fetchImpl = (async (url: string, init: RequestInit) => {
    requests.push({ url, body: String(init.body), headers: init.headers as Record<string, string> })
    const r = responses[Math.min(i++, responses.length - 1)]
    if (r === 'throw') throw new TypeError('network')
    return new Response(r.status === 200 ? (r.body ?? 'AUDIO') : null, { status: r.status })
  }) as unknown as typeof fetch
  const played: string[] = []
  let ended: (() => void) | null = null
  let failed: (() => void) | null = null
  let stops = 0
  const player: AudioPlayer = {
    play(blob, onEnd, onFail) { void blob.text().then((t) => played.push(t)); ended = onEnd; failed = onFail },
    stop() { stops++; ended = null; failed = null },
  }
  const fallbackSaid: string[] = []
  const fallback: SpeechEngine = { speak(t, onEnd) { fallbackSaid.push(t); onEnd() }, cancel() {} }
  const engine = createServerSpeechEngine({ baseUrl: 'http://api', player, fallback, headers: () => ({ Authorization: 'Bearer t' }), fetchImpl })
  return { engine, requests, played, fallbackSaid, end: () => ended?.(), fail: () => failed?.(), stops: () => stops }
}

test('asks the server for each sentence with the auth headers and plays the audio', async () => {
  const s = setup([{ status: 200 }])
  let done = 0
  s.engine.speak('Hello there.', () => done++)
  await tick(); await tick()
  assert.equal(s.requests[0].url, 'http://api/api/v1/voice/speak')
  assert.deepEqual(JSON.parse(s.requests[0].body), { text: 'Hello there.' })
  assert.equal(s.requests[0].headers.Authorization, 'Bearer t')
  assert.deepEqual(s.played, ['AUDIO'])
  s.end()
  assert.equal(done, 1)
})

test('503 means no server voice: the fallback speaks, and the server is not asked again', async () => {
  const s = setup([{ status: 503 }])
  s.engine.speak('One.', () => {})
  await tick(); await tick()
  s.engine.speak('Two.', () => {})
  await tick()
  assert.deepEqual(s.fallbackSaid, ['One.', 'Two.'])
  assert.equal(s.requests.length, 1)
})

test('401 and 403 are also remembered (a demo caller is never asked again)', async () => {
  for (const status of [401, 403, 404, 405]) {
    const s = setup([{ status }])
    s.engine.speak('One.', () => {})
    await tick(); await tick()
    s.engine.speak('Two.', () => {})
    await tick()
    assert.equal(s.requests.length, 1, String(status))
    assert.deepEqual(s.fallbackSaid, ['One.', 'Two.'])
  }
})

test('one failed sentence (network error or 502) uses the fallback and the next sentence tries the server again', async () => {
  for (const first of ['throw', { status: 502 }] as const) {
    const s = setup([first, { status: 200 }])
    s.engine.speak('One.', () => {})
    await tick(); await tick()
    s.engine.speak('Two.', () => {})
    await tick(); await tick()
    assert.deepEqual(s.fallbackSaid, ['One.'])
    assert.equal(s.requests.length, 2)
    assert.deepEqual(s.played, ['AUDIO'])
  }
})

test('an empty audio reply is treated as a failure', async () => {
  const s = setup([{ status: 200, body: '' }])
  s.engine.speak('One.', () => {})
  await tick(); await tick()
  assert.deepEqual(s.fallbackSaid, ['One.'])
  assert.deepEqual(s.played, [])
})

test('when the browser refuses to play the clip the fallback speaks the same sentence', async () => {
  const s = setup([{ status: 200 }])
  let done = 0
  s.engine.speak('One.', () => done++)
  await tick(); await tick()
  s.fail()
  assert.deepEqual(s.fallbackSaid, ['One.'])
  assert.equal(done, 1)
})

test('cancel stops playback and a clip that arrives after it is never played', async () => {
  const s = setup([{ status: 200 }])
  let done = 0
  s.engine.speak('One.', () => done++)
  s.engine.cancel()
  await tick(); await tick()
  assert.deepEqual(s.played, [])
  assert.equal(done, 0)
  assert.ok(s.stops() >= 1)
})

test('preload fetches ahead and the later speak reuses that request', async () => {
  const s = setup([{ status: 200 }])
  s.engine.preload?.('Next one.')
  s.engine.speak('Next one.', () => {})
  await tick(); await tick()
  assert.equal(s.requests.length, 1)
  assert.deepEqual(s.played, ['AUDIO'])
})

test('inside the queue the next sentence is fetched while the first plays, and playing continues in order', async () => {
  const s = setup([{ status: 200 }])
  const queue = createSpeechQueue(s.engine)
  queue.say('First sentence. Second sentence.')
  await tick(); await tick()
  assert.equal(s.requests.length, 2, 'the second sentence was not fetched ahead')
  s.end()
  await tick(); await tick()
  assert.equal(s.played.length, 2)
})
