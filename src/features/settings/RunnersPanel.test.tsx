import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { RunnersPanel } from './RunnersPanel'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const runner = { id: 'rnr_1', name: 'owner-pc', os: 'windows', online: true, sandbox: 'lite' }

async function mount(api: Record<string, unknown>) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  await act(async () => { createRoot(el).render(<RunnersPanel baseUrl="http://api" api={api as never} />) })
  return el
}
const click = async (el: Element, text: string) => {
  const b = Array.from(el.querySelectorAll('button')).find((x) => x.textContent?.includes(text)) as HTMLElement
  await act(async () => { b.click() })
}

it('lists paired computers and shows a new pairing code once', async () => {
  const el = await mount({ list: async () => [runner], create: async () => ({ code: '482913', expiresAt: new Date(Date.now() + 600_000).toISOString() }), revoke: vi.fn() })
  expect(el.textContent).toContain('owner-pc · windows · online')
  await click(el, 'Pair a new computer')
  expect(el.querySelector('[data-role="code"]')?.textContent).toContain('482913')
})

it('removing needs a second tap, then calls revoke and reloads', async () => {
  const revoke = vi.fn().mockResolvedValue(undefined)
  const list = vi.fn().mockResolvedValue([runner])
  const el = await mount({ list, create: vi.fn(), revoke })
  await click(el, 'Remove')
  expect(revoke).not.toHaveBeenCalled()
  await click(el, 'Yes, remove')
  expect(revoke).toHaveBeenCalledWith('http://api', 'rnr_1')
  expect(list).toHaveBeenCalledTimes(2)
})

it('shows the error text when the server refuses', async () => {
  const el = await mount({ list: async () => { throw new Error('Sign in with your owner token to do this.') }, create: vi.fn(), revoke: vi.fn() })
  expect(el.querySelector('[role="alert"]')?.textContent).toContain('Sign in')
})

it('with the default api it asks the server for runners once, not on every render', async () => {
  const calls: string[] = []
  const real = globalThis.fetch
  globalThis.fetch = (async (url: string) => { calls.push(String(url)); return new Response(JSON.stringify({ items: [] }), { status: 200 }) }) as unknown as typeof fetch
  try {
    const el = document.createElement('div')
    document.body.appendChild(el)
    await act(async () => { createRoot(el).render(<RunnersPanel baseUrl="http://api" />) })
    await act(async () => { await new Promise((r) => setTimeout(r, 30)) })
    expect(calls.filter((u) => u.endsWith('/api/v1/runners')).length).toBe(1)
  } finally { globalThis.fetch = real }
})

it('removes the pairing code from the screen when it expires', async () => {
  vi.useFakeTimers()
  try {
    const expiresAt = new Date(Date.now() + 60_000).toISOString()
    const el = await mount({ list: async () => [], create: async () => ({ code: '482913', expiresAt }), revoke: vi.fn() })
    await click(el, 'Pair a new computer')
    expect(el.querySelector('[data-role="code"]')).not.toBeNull()
    await act(async () => { vi.advanceTimersByTime(61_000) })
    expect(el.querySelector('[data-role="code"]')).toBeNull()
    expect(el.textContent).toContain('expired')
  } finally { vi.useRealTimers() }
})
