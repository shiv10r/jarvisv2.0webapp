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
  const el = await mount({ list: async () => [runner], create: async () => ({ code: '482913', expiresAt: '2026-11-30T12:00:00Z' }), revoke: vi.fn() })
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
