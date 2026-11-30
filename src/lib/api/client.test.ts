import { describe, expect, it, vi } from 'vitest'
import { ApiError, createRun } from './client'

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('createRun', () => {
  it('posts the text and returns the run id', async () => {
    const f = vi.fn(async () => json(202, { runId: 'run_1', status: 'queued' }))
    expect(await createRun('http://api', 'list files', f as unknown as typeof fetch)).toBe('run_1')
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://api/api/v1/runs')
    expect(JSON.parse(init.body as string)).toEqual({ mode: 'ask', input: { kind: 'text', text: 'list files' }, conversationId: expect.stringMatching(/^c_[0-9a-f]{24}$/) })
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBeTruthy()
  })

  it('turns a problem+json error into a readable message', async () => {
    const f = vi.fn(async () => json(400, { title: 'Validation failed', detail: 'text is required' }))
    await expect(createRun('http://api', '', f as unknown as typeof fetch)).rejects.toMatchObject({ message: 'text is required', status: 400 })
  })

  it('says so when the API cannot be reached', async () => {
    const f = vi.fn(async () => { throw new TypeError('failed to fetch') })
    const err = await createRun('http://api', 'x', f as unknown as typeof fetch).catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.message).toMatch(/Can't reach Jarvis/)
  })

  it('rejects a response without a run id', async () => {
    const f = vi.fn(async () => json(202, {}))
    await expect(createRun('http://api', 'x', f as unknown as typeof fetch)).rejects.toThrow(/Unexpected/)
  })
})
