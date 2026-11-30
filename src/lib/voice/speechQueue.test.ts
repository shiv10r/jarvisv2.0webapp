import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSpeechQueue, type SpeechEngine } from './speechQueue.ts'

function fakeEngine() {
  const said: string[] = []
  let finish: (() => void) | null = null
  let cancels = 0
  const engine: SpeechEngine = {
    speak(text, onEnd) { said.push(text); finish = onEnd },
    cancel() { cancels++; finish = null },
  }
  return { engine, said, end: () => finish?.(), staleEnd: (cb: (() => void) | null) => cb?.(), get cancels() { return cancels } }
}

test('speaks a reply one sentence at a time, in order', () => {
  const f = fakeEngine()
  const q = createSpeechQueue(f.engine)
  q.say('First one. Second one. Third one.')
  assert.deepEqual(f.said, ['First one.'])
  f.end(); assert.deepEqual(f.said, ['First one.', 'Second one.'])
  f.end(); f.end()
  assert.deepEqual(f.said, ['First one.', 'Second one.', 'Third one.'])
  assert.equal(q.isSpeaking(), false)
})

test('stop clears the rest and a late end of the old sentence does nothing', () => {
  const f = fakeEngine()
  const q = createSpeechQueue(f.engine)
  q.say('One. Two. Three.')
  let late: (() => void) | null = null
  const original = f.engine.speak
  f.engine.speak = (t, onEnd) => { late = onEnd; original(t, onEnd) }
  q.stop()
  f.staleEnd(late)
  assert.deepEqual(f.said, ['One.'])
  assert.equal(q.isSpeaking(), false)
})

test('a new reply replaces the old one', () => {
  const f = fakeEngine()
  const q = createSpeechQueue(f.engine)
  q.say('Old one. Old two.')
  q.say('New one.')
  assert.deepEqual(f.said, ['Old one.', 'New one.'])
  f.end()
  assert.equal(q.isSpeaking(), false)
})

test('reports when speaking starts and stops, and stop with nothing playing is safe', () => {
  const f = fakeEngine()
  const changes: boolean[] = []
  const q = createSpeechQueue(f.engine, (s) => changes.push(s))
  q.stop()
  q.say('Hello there.')
  f.end()
  assert.deepEqual(changes, [true, false])
})

test('empty or blank text says nothing', () => {
  const f = fakeEngine()
  const q = createSpeechQueue(f.engine)
  q.say('   ')
  assert.deepEqual(f.said, [])
  assert.equal(q.isSpeaking(), false)
})
