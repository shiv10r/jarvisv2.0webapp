import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { MemoryPanel } from './MemoryPanel'
import type { Note } from './memoryApi'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const notes: Note[] = [
  { id: 'n1', text: 'Remember the milk', at: '2026-12-01T10:00:00Z' },
  { id: 'n2', text: 'x'.repeat(60), at: '2026-12-02T10:00:00Z' },
]

async function mount(load: () => Promise<Note[]>, remove: (baseUrl: string, id: string) => Promise<void>) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  await act(async () => { createRoot(el).render(<MemoryPanel baseUrl="http://api" load={load} remove={remove} />) })
  return el
}

const click = async (el: Element, text: string) => {
  const b = Array.from(el.querySelectorAll('button')).find((x) => x.textContent?.includes(text)) as HTMLElement
  await act(async () => { b.click() })
}

it('lists notes as plain text with a Forget label of the first 40 characters', async () => {
  const el = await mount(async () => notes, vi.fn())
  expect(el.textContent).toContain('Remember the milk')
  const buttons = Array.from(el.querySelectorAll('button'))
  expect(buttons[0].getAttribute('aria-label')).toBe('Forget: Remember the milk')
  expect(buttons[1].getAttribute('aria-label')).toBe(`Forget: ${'x'.repeat(40)}`)
  expect(el.textContent).toContain('x'.repeat(60))
})

it('needs a second tap to delete, then removes the note', async () => {
  const remove = vi.fn().mockResolvedValue(undefined)
  const el = await mount(async () => notes, remove)
  await click(el, 'Forget')
  expect(remove).not.toHaveBeenCalled()
  expect(el.textContent).toContain('Confirm forget')
  await click(el, 'Confirm forget')
  expect(remove).toHaveBeenCalledWith('http://api', 'n1')
  expect(el.textContent).not.toContain('Remember the milk')
})

it('keeps the note and shows the error when a delete fails', async () => {
  const remove = vi.fn().mockRejectedValue(new Error('Could not forget it'))
  const el = await mount(async () => notes, remove)
  await click(el, 'Forget')
  await click(el, 'Confirm forget')
  expect(el.textContent).toContain('Remember the milk')
  expect(el.querySelector('[role="alert"]')?.textContent).toContain('Could not forget it')
})

it('shows the empty text when nothing is remembered', async () => {
  const el = await mount(async () => [], vi.fn())
  expect(el.textContent).toContain('Nothing yet. Ask Jarvis to remember something and approve it.')
})
