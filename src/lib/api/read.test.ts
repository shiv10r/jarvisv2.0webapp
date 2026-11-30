import { expect, test } from 'vitest'
import { listRuns, listAudit } from './read'

const fake = (status: number, body: unknown, seen: string[] = []) =>
  (async (url: string) => { seen.push(url); return new Response(JSON.stringify(body), { status }) }) as unknown as typeof fetch

test('listRuns reads items and the next cursor', async () => {
  const seen: string[] = []
  const p = await listRuns('http://api', 20, 'abc', fake(200, { items: [{ id: 'r1' }], nextCursor: 'n' }, seen))
  expect(p.items.length).toBe(1); expect(p.nextCursor).toBe('n')
  expect(seen[0]).toBe('http://api/api/v1/runs?limit=20&cursor=abc')
})
test('limit is clamped to 1..100 and a missing cursor is null', async () => {
  const seen: string[] = []
  const p = await listAudit('http://api', 9999, null, fake(200, { items: [] }, seen))
  expect(p.nextCursor).toBeNull(); expect(seen[0]).toMatch(/limit=100$/)
})
test('401 gives a sign-in message; other failures carry the status; bad bodies are rejected', async () => {
  await expect(listRuns('http://api', 5, null, fake(401, {}))).rejects.toThrow(/Sign in/)
  await expect(listRuns('http://api', 5, null, fake(500, {}))).rejects.toThrow(/500/)
  await expect(listRuns('http://api', 5, null, fake(200, { nope: 1 }))).rejects.toThrow(/Unexpected/)
  await expect(listRuns('http://api', 5, null, (async () => { throw new TypeError('x') }) as unknown as typeof fetch)).rejects.toThrow(/Can't reach/)
})
