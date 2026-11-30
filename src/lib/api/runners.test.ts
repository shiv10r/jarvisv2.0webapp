import { expect, test } from 'vitest'
import { createPairingCode, listRunners, revokeRunner } from './runners'

const fake = (status: number, body: unknown, seen: Array<{ url: string; method?: string }> = []) =>
  (async (url: string, init?: RequestInit) => { seen.push({ url, method: init?.method }); return new Response(status === 204 ? null : JSON.stringify(body), { status }) }) as unknown as typeof fetch

test('lists runners and drops rows without an id', async () => {
  const r = await listRunners('http://api', fake(200, { items: [{ id: 'rnr_1', name: 'pc', os: 'windows', online: true, sandbox: 'lite' }, { name: 'bad' }] }))
  expect(r.map((x) => x.id)).toEqual(['rnr_1'])
})

test('creates a pairing code with POST', async () => {
  const seen: Array<{ url: string; method?: string }> = []
  const c = await createPairingCode('http://api', fake(201, { code: '482913', expiresAt: '2026-11-30T12:00:00Z', qrPayload: 'x' }, seen))
  expect(c).toEqual({ code: '482913', expiresAt: '2026-11-30T12:00:00Z' })
  expect(seen[0]).toEqual({ url: 'http://api/api/v1/runners/pairing-codes', method: 'POST' })
})

test('revoke sends DELETE to the encoded id', async () => {
  const seen: Array<{ url: string; method?: string }> = []
  await revokeRunner('http://api', 'rnr/1', fake(204, null, seen))
  expect(seen[0]).toEqual({ url: 'http://api/api/v1/runners/rnr%2F1', method: 'DELETE' })
})

test('errors: 401 sign in, 429 slow down, server detail, bad body', async () => {
  await expect(listRunners('http://api', fake(401, {}))).rejects.toThrow(/Sign in/)
  await expect(createPairingCode('http://api', fake(429, {}))).rejects.toThrow(/Too many/)
  await expect(revokeRunner('http://api', 'x', fake(404, { detail: 'Not found' }))).rejects.toThrow(/Not found/)
  await expect(createPairingCode('http://api', fake(201, { nope: 1 }))).rejects.toThrow(/Unexpected/)
})
