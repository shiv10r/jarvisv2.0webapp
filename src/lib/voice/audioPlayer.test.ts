import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createAudioPlayer } from './audioPlayer.ts'

type FakeAudio = {
  url: string
  onended: (() => void) | null
  onerror: (() => void) | null
  plays: number
  pauses: number
  play(): Promise<void>
  pause(): void
}

let created: FakeAudio[] = []
let revoked: string[] = []
let urls = 0
let playRejects = false
const originals = { Audio: globalThis.Audio, create: URL.createObjectURL, revoke: URL.revokeObjectURL }

class FakeAudioElement {
  url: string
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  plays = 0
  pauses = 0
  constructor(url: string) { this.url = url; created.push(this as unknown as FakeAudio) }
  play(): Promise<void> { this.plays++; return playRejects ? Promise.reject(new Error('autoplay blocked')) : Promise.resolve() }
  pause(): void { this.pauses++ }
}

beforeEach(() => {
  created = []; revoked = []; urls = 0; playRejects = false
  ;(globalThis as Record<string, unknown>).Audio = FakeAudioElement
  ;(URL as unknown as Record<string, unknown>).createObjectURL = () => `blob:clip-${++urls}`
  ;(URL as unknown as Record<string, unknown>).revokeObjectURL = (url: string) => revoked.push(url)
})

afterEach(() => {
  ;(globalThis as Record<string, unknown>).Audio = originals.Audio
  ;(URL as unknown as Record<string, unknown>).createObjectURL = originals.create
  ;(URL as unknown as Record<string, unknown>).revokeObjectURL = originals.revoke
})

const tick = () => new Promise((r) => setTimeout(r, 0))

test('plays a clip and releases its memory when it ends', () => {
  const player = createAudioPlayer()
  let ends = 0
  let fails = 0
  player.play(new Blob(['x']), () => ends++, () => fails++)
  assert.equal(created.length, 1)
  assert.equal(created[0].url, 'blob:clip-1')
  assert.equal(created[0].plays, 1)
  created[0].onended?.()
  assert.equal(ends, 1)
  assert.equal(fails, 0)
  assert.deepEqual(revoked, ['blob:clip-1'])
  assert.equal(created[0].pauses, 1)
})

test('a refused play reports the failure and releases the clip', async () => {
  playRejects = true
  const player = createAudioPlayer()
  let ends = 0
  let fails = 0
  player.play(new Blob(['x']), () => ends++, () => fails++)
  await tick()
  assert.equal(fails, 1)
  assert.equal(ends, 0)
  assert.deepEqual(revoked, ['blob:clip-1'])
})

test('a new clip stops the old one, and stop is safe when nothing is playing', () => {
  const player = createAudioPlayer()
  player.play(new Blob(['first']), () => {}, () => {})
  player.play(new Blob(['second']), () => {}, () => {})
  assert.equal(created.length, 2)
  assert.equal(created[0].pauses, 1)
  assert.deepEqual(revoked, ['blob:clip-1'])
  player.stop()
  assert.equal(created[1].pauses, 1)
  assert.deepEqual(revoked, ['blob:clip-1', 'blob:clip-2'])
  player.stop()
  assert.equal(revoked.length, 2)
})
