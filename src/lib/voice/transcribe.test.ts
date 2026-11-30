import { test } from 'node:test'
import assert from 'node:assert/strict'
import { transcribeAudio, TranscribeError } from './transcribe.ts'

const audio = new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' })
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

test('posts the recording as audio and returns the trimmed text', async () => {
  let seen: { url: string; init: RequestInit } | null = null
  const fake = (async (url: string, init: RequestInit) => { seen = { url, init }; return json(200, { text: '  list the files ' }) }) as unknown as typeof fetch
  assert.equal(await transcribeAudio('http://api', audio, fake), 'list the files')
  assert.equal(seen!.url, 'http://api/api/v1/voice/transcribe')
  assert.equal(seen!.init.method, 'POST')
  assert.equal((seen!.init.headers as Record<string, string>)['content-type'], 'audio/webm')
})

test('silence (empty text) is an empty string, not an error', async () => {
  const fake = (async () => json(200, { text: '' })) as unknown as typeof fetch
  assert.equal(await transcribeAudio('http://api', audio, fake), '')
})

test('a server problem becomes a TranscribeError carrying its message', async () => {
  const fake = (async () => json(503, { detail: 'No GROQ_API_KEY is configured.' })) as unknown as typeof fetch
  await assert.rejects(() => transcribeAudio('http://api', audio, fake), (e: unknown) => e instanceof TranscribeError && e.status === 503 && /GROQ_API_KEY/.test(e.message))
})

test('a network failure says it could not reach Jarvis', async () => {
  const fake = (async () => { throw new TypeError('failed') }) as unknown as typeof fetch
  await assert.rejects(() => transcribeAudio('http://api', audio, fake), (e: unknown) => e instanceof TranscribeError && e.status === 0 && /reach Jarvis/.test(e.message))
})

test('a reply without text is treated as silence', async () => {
  const fake = (async () => json(200, {})) as unknown as typeof fetch
  assert.equal(await transcribeAudio('http://api', audio, fake), '')
})
