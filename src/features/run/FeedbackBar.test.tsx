import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { FeedbackBar } from './FeedbackBar'
import { sendFeedback } from '../../lib/api/feedback'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(send = vi.fn().mockResolvedValue(undefined)) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  act(() => createRoot(el).render(<FeedbackBar send={send} />))
  const q = (role: string) => el.querySelector(`[data-role="${role}"]`) as HTMLElement
  return { el, q, send }
}

it('one tap saves "it worked"', async () => {
  const t = mount()
  await act(async () => { t.q('feedback-good').click() })
  expect(t.send).toHaveBeenCalledWith('good', '')
  expect(t.el.textContent).toContain('Thanks, saved')
})

it('"it didn\'t work" asks what went wrong and sends the note', async () => {
  const t = mount()
  act(() => t.q('feedback-bad').click())
  const box = t.q('feedback-note') as HTMLTextAreaElement
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(box, 'the page was blank')
    box.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => { t.q('feedback-send').click() })
  expect(t.send).toHaveBeenCalledWith('bad', 'the page was blank')
})

it('a failed save shows a plain message and lets the person try again', async () => {
  const t = mount(vi.fn().mockRejectedValue(new Error('Could not save that (500).')))
  await act(async () => { t.q('feedback-good').click() })
  expect(t.el.querySelector('[role="alert"]')?.textContent).toContain('Could not save')
  expect(t.q('feedback-good')).not.toBeNull()
})

it('sendFeedback posts the rating and a short note, and maps refusals to plain words', async () => {
  const calls: Array<{ url: string; body: string }> = []
  const ok = (async (url: string, init: RequestInit) => { calls.push({ url, body: String(init.body) }); return new Response('{}', { status: 202 }) }) as unknown as typeof fetch
  await sendFeedback('http://api', 'run_1', 'bad', '  x'.repeat(400), ok)
  expect(calls[0].url).toBe('http://api/api/v1/runs/run_1/feedback')
  expect(JSON.parse(calls[0].body).note.length).toBeLessThanOrEqual(500)
  const refuse = (async () => new Response('{}', { status: 401 })) as unknown as typeof fetch
  await expect(sendFeedback('http://api', 'run_1', 'good', '', refuse)).rejects.toThrow(/owner token/)
})
