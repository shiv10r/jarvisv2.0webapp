import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'

// Runs public/sw.js against a fake worker scope, so the real file is what is tested.
const code = readFileSync('public/sw.js', 'utf8')

function load() {
  const listeners: Record<string, (e: unknown) => void> = {}
  const cache = { addAll: vi.fn(async () => {}), put: vi.fn(async () => {}) }
  const caches = { open: vi.fn(async () => cache), keys: vi.fn(async () => []), delete: vi.fn(async () => true), match: vi.fn(async () => undefined) }
  const self = { addEventListener: (t: string, fn: (e: unknown) => void) => { listeners[t] = fn }, location: { origin: 'https://app.example' }, skipWaiting: vi.fn(async () => {}), clients: { claim: vi.fn(async () => {}) } }
  const fetchFn = vi.fn(async () => new Response('ok'))
  new Function('self', 'caches', 'fetch', code)(self, caches, fetchFn)
  const fire = (url: string, init: { method?: string; mode?: string } = {}) => {
    const respondWith = vi.fn()
    listeners.fetch({ request: { url, method: init.method ?? 'GET', mode: init.mode ?? 'cors', clone: () => ({}) }, respondWith })
    return respondWith
  }
  return { listeners, caches, cache, fetchFn, fire }
}

describe('service worker', () => {
  it('registers install, activate and fetch handlers and precaches only the shell', async () => {
    const w = load()
    expect(Object.keys(w.listeners).sort()).toEqual(['activate', 'fetch', 'install'])
    const waits: Promise<unknown>[] = []
    w.listeners.install({ waitUntil: (p: Promise<unknown>) => waits.push(p) })
    await Promise.all(waits)
    expect(w.cache.addAll).toHaveBeenCalledWith(['/', '/manifest.webmanifest', '/icon.svg'])
  })

  it('never handles the API, the live connection, other origins or any non-GET request', () => {
    const w = load()
    expect(w.fire('https://app.example/api/v1/runs')).not.toHaveBeenCalled()
    expect(w.fire('https://app.example/hubs/agent')).not.toHaveBeenCalled()
    expect(w.fire('https://api.other.example/api/v1/runs')).not.toHaveBeenCalled()
    expect(w.fire('https://app.example/assets/app.js', { method: 'POST' })).not.toHaveBeenCalled()
    expect(w.fire('https://app.example/assets/app.js', { method: 'DELETE' })).not.toHaveBeenCalled()
  })

  it('handles page navigation (network first) and static files (cache first)', () => {
    const w = load()
    expect(w.fire('https://app.example/', { mode: 'navigate' })).toHaveBeenCalledTimes(1)
    expect(w.fire('https://app.example/assets/app-abc.js')).toHaveBeenCalledTimes(1)
  })

  it('removes old cache versions on activate', async () => {
    const w = load()
    w.caches.keys.mockResolvedValueOnce(['jarvis-shell-v0', 'jarvis-shell-v1'] as never)
    const waits: Promise<unknown>[] = []
    w.listeners.activate({ waitUntil: (p: Promise<unknown>) => waits.push(p) })
    await Promise.all(waits)
    expect(w.caches.delete).toHaveBeenCalledWith('jarvis-shell-v0')
    expect(w.caches.delete).not.toHaveBeenCalledWith('jarvis-shell-v1')
  })
})

describe('manifest', () => {
  it('is installable: name, start url, standalone display and an icon', () => {
    const m = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
    expect(m.name).toBe('Jarvis')
    expect(m.display).toBe('standalone')
    expect(m.start_url).toBe('/')
    expect(m.icons.length).toBeGreaterThan(0)
  })
})
