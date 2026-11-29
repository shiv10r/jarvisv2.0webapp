import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { WakeBanner } from './WakeBanner'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type WakeFn = NonNullable<Parameters<typeof WakeBanner>[0]['wake']>
type Opts = Parameters<WakeFn>[0]

function mount(wake: WakeFn, fetchImpl: typeof fetch = vi.fn() as unknown as typeof fetch) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  act(() => root.render(<WakeBanner baseUrl="http://api" wake={wake} fetchImpl={fetchImpl} />))
  return { el, text: () => el.querySelector('[data-role="wake"]')?.textContent ?? '', unmount: () => { act(() => root.unmount()); el.remove() } }
}

describe('WakeBanner', () => {
  it('stays silent when the server answers right away', async () => {
    const wake: WakeFn = async () => ({ ok: true, elapsedMs: 120 })
    const w = mount(wake)
    await act(async () => { await Promise.resolve() })
    expect(w.text()).toBe('')
    w.unmount()
  })

  it('says the server is waking once it takes longer than a moment', async () => {
    let tick: (ms: number) => void = () => {}
    let finish: (v: { ok: boolean; elapsedMs: number }) => void = () => {}
    const wake: WakeFn = (o: Opts) => new Promise((resolve) => { tick = o.onTick!; finish = resolve })
    const w = mount(wake)
    act(() => tick(500))
    expect(w.text()).toBe('')
    act(() => tick(7000))
    expect(w.text()).toMatch(/Waking the server… 7s/)
    await act(async () => { finish({ ok: true, elapsedMs: 8000 }) })
    expect(w.text()).toBe('')
    w.unmount()
  })

  it('shows a clear message when the server never answers', async () => {
    const wake: WakeFn = async () => ({ ok: false, elapsedMs: 90_000 })
    const w = mount(wake)
    await act(async () => { await Promise.resolve() })
    expect(w.text()).toMatch(/Can't reach Jarvis at http:\/\/api/)
    w.unmount()
  })

  it('checks the health route on the configured API address', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}')) as unknown as typeof fetch
    let seen = ''
    const wake: WakeFn = async (o: Opts) => { await o.fetch('/api/v1/health'); return { ok: true, elapsedMs: 1 } }
    const w = mount(wake, ((u: string) => { seen = u; return fetchImpl(u) }) as unknown as typeof fetch)
    await act(async () => { await Promise.resolve() })
    expect(seen).toBe('http://api/api/v1/health')
    w.unmount()
  })
})
