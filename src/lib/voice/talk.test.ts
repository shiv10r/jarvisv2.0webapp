import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTalk } from './talk.ts'
import { SpeechError } from './speechError.ts'

function deps(over: Partial<Parameters<typeof createTalk>[0]> = {}) {
  const calls: string[] = []
  return {
    calls,
    d: {
      listen: async () => 'hello from the browser',
      record: async () => { calls.push('record'); return 'hello from the server' },
      stopListening: () => calls.push('stopListening'),
      stopRecording: () => calls.push('stopRecording'),
      canRecord: true,
      ...over,
    },
  }
}

test('the browser engine is used first and its words are returned', async () => {
  const { d, calls } = deps()
  assert.equal(await createTalk(d).start(), 'hello from the browser')
  assert.deepEqual(calls, [])
})

test('when the browser engine fails while the button is held, recording takes over for the rest of the press', async () => {
  for (const code of ['network', 'service-not-allowed', 'unstable', 'language-not-supported']) {
    const { d, calls } = deps({ listen: async () => { throw new SpeechError(code) } })
    assert.equal(await createTalk(d).start(), 'hello from the server', code)
    assert.deepEqual(calls, ['record'], code)
  }
})

test('a blocked or missing microphone is reported, not worked around', async () => {
  for (const code of ['not-allowed', 'audio-capture']) {
    const { d, calls } = deps({ listen: async () => { throw new SpeechError(code) } })
    await assert.rejects(createTalk(d).start(), (e: Error) => e instanceof SpeechError && e.code === code && e.message.length > 20, code)
    assert.deepEqual(calls, [], code)
  }
})

test('without recording support the browser failure is reported', async () => {
  const { d } = deps({ listen: async () => { throw new SpeechError('network') }, canRecord: false })
  await assert.rejects(createTalk(d).start(), /could not be reached/)
})

test('if the person already let go when the engine failed, nothing new starts but the reason is still told', async () => {
  let fail: (e: Error) => void = () => {}
  const { d, calls } = deps({ listen: () => new Promise<string>((_, reject) => { fail = reject }) })
  const talk = createTalk(d)
  const pending = talk.start()
  talk.stop()
  fail(new SpeechError('network'))
  await assert.rejects(pending, (e: Error) => e instanceof SpeechError && e.code === 'network')
  assert.deepEqual(calls, ['stopListening', 'stopRecording'], 'a recording started after release')
})

test('letting go ends both the browser engine and a recording', () => {
  const { d, calls } = deps()
  createTalk(d).stop()
  assert.deepEqual(calls, ['stopListening', 'stopRecording'])
})

test('every error code has a plain sentence', () => {
  for (const code of ['not-allowed', 'service-not-allowed', 'network', 'audio-capture', 'unstable', 'whatever'])
    assert.match(new SpeechError(code).message, /\w+ \w+ \w+ \w+/)
})
