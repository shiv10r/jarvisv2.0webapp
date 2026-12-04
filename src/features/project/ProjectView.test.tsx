import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { ProjectView } from './ProjectView'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const entries = [{ path: 'dash', kind: 'dir' as const }, { path: 'dash/app.js', kind: 'file' as const, size: 20 }, { path: 'dash/index.html', kind: 'file' as const, size: 50 }, { path: 'README.md', kind: 'file' as const, size: 5 }]
const files: Record<string, string> = { 'dash/index.html': '<h1>Forms</h1>', 'dash/app.js': 'const a = 1\nconst b = 2', 'README.md': '# hi' }

async function mount(list = vi.fn().mockResolvedValue(entries), read = vi.fn(async (_: string, p: string) => ({ path: p, text: files[p], binary: false }))) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  await act(async () => { createRoot(el).render(<ProjectView baseUrl="http://api" api={{ list, read } as never} />) })
  return { el, list, read, q: (role: string) => el.querySelector(`[data-role="${role}"]`) as HTMLElement }
}

it('shows the files, the code of the built page and the running app side by side', async () => {
  const t = await mount()
  expect(t.q('project-files').textContent).toContain('app.js')
  expect(t.q('project-code').textContent).toContain('dash/index.html')
  expect(t.q('project-code').textContent).toContain('<h1>Forms</h1>')
  const frame = t.q('project-preview').querySelector('iframe') as HTMLIFrameElement
  expect(frame.src).toBe('http://api/preview/dash/index.html')
  expect((t.q('project-open') as HTMLAnchorElement).href).toBe('http://api/preview/dash/index.html')
})

it('clicking a script shows its numbered code and keeps the app of the same folder running', async () => {
  const t = await mount()
  const button = Array.from(t.q('project-files').querySelectorAll('button')).find((b) => b.textContent === 'app.js') as HTMLElement
  await act(async () => { button.click() })
  expect(t.q('project-code').textContent).toContain('const b = 2')
  expect(t.q('project-code').textContent).toContain('2')
  expect((t.q('project-preview').querySelector('iframe') as HTMLIFrameElement).src).toBe('http://api/preview/dash/index.html')
})

it('an empty project and a failing load say so in plain words', async () => {
  const empty = await mount(vi.fn().mockResolvedValue([]))
  expect(empty.el.textContent).toContain('Nothing here yet')
  const bad = await mount(vi.fn().mockRejectedValue(new Error('Sign in with your owner token to see the project.')))
  expect(bad.el.querySelector('[role="alert"]')?.textContent).toContain('Sign in')
})

it('refresh asks the server again', async () => {
  const t = await mount()
  await act(async () => { t.q('project-refresh').click() })
  expect(t.list).toHaveBeenCalledTimes(2)
})

it('loading finishes even when the parent changes refreshKey while the first load is still running', async () => {
  let release: (v: typeof entries) => void = () => {}
  const slow = vi.fn().mockImplementationOnce(() => new Promise<typeof entries>((r) => { release = r })).mockResolvedValue(entries)
  const read = vi.fn(async (_: string, p: string) => ({ path: p, text: files[p], binary: false }))
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  const api = { list: slow, read } as never
  await act(async () => { root.render(<ProjectView baseUrl="http://api" refreshKey={0} api={api} />) })
  await act(async () => { root.render(<ProjectView baseUrl="http://api" refreshKey={1} api={api} />) })
  await act(async () => { release(entries) })
  expect(el.querySelector('[data-role="project-files"]')?.textContent).toContain('app.js')
  expect((el.querySelector('[data-role="project-refresh"]') as HTMLButtonElement).disabled).toBe(false)
})
