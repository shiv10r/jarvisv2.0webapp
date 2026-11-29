import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it } from 'vitest'
import { TerminalPanel, type RunnerOutput } from './TerminalPanel'

let root: ReturnType<typeof createRoot> | undefined
let host: HTMLDivElement | undefined

function mount(chunks: RunnerOutput[]): HTMLDivElement {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => {
    root!.render(<TerminalPanel chunks={chunks} />)
  })
  return host
}

async function update(chunks: RunnerOutput[]): Promise<void> {
  await act(async () => {
    root!.render(<TerminalPanel chunks={chunks} />)
  })
}

function stubScroll(element: HTMLElement, initialHeight: number): (height: number) => void {
  let scrollHeight = initialHeight
  Object.defineProperty(element, 'scrollHeight', { configurable: true, get: () => scrollHeight })
  Object.defineProperty(element, 'clientHeight', { configurable: true, get: () => 100 })
  Object.defineProperty(element, 'scrollTop', { configurable: true, writable: true, value: 0 })
  return (height: number) => {
    scrollHeight = height
  }
}

async function scroll(element: HTMLElement, top: number): Promise<void> {
  await act(async () => {
    element.scrollTop = top
    element.dispatchEvent(new Event('scroll', { bubbles: true }))
  })
}

afterEach(() => {
  if (root) act(() => root!.unmount())
  host?.remove()
  root = undefined
  host = undefined
})

it('renders chunks 1,0 as 0 then 1', () => {
  const container = mount([
    { callId: 'tc_1', stream: 'stdout', chunkIndex: 1, text: 'second' },
    { callId: 'tc_1', stream: 'stdout', chunkIndex: 0, text: 'first' },
  ])

  const lines = [...container.querySelectorAll('[data-stream]')].map((line) => line.textContent)
  expect(lines).toEqual(['first', 'second'])
})

it('removes ANSI colour codes from output', () => {
  const container = mount([
    { callId: 'tc_1', stream: 'stdout', chunkIndex: 0, text: '\u001b[31mred\u001b[0m' },
  ])

  expect(container.textContent).toBe('red')
})

it('shows script output as visible text', () => {
  const text = '<script>alert(1)</script>'
  const container = mount([
    { callId: 'tc_1', stream: 'stdout', chunkIndex: 0, text },
  ])

  expect(container.textContent).toBe(text)
  expect(container.querySelector('script')).toBeNull()
})

it('marks stderr chunks with data-stream="stderr"', () => {
  const container = mount([
    { callId: 'tc_1', stream: 'stdout', chunkIndex: 0, text: 'out' },
    { callId: 'tc_1', stream: 'stderr', chunkIndex: 1, text: 'err' },
  ])

  const stderr = container.querySelectorAll('[data-stream="stderr"]')
  expect(stderr).toHaveLength(1)
  expect(stderr[0].textContent).toBe('err')
})

it('sticks to the bottom unless the user scrolls up', async () => {
  const chunks: RunnerOutput[] = [
    { callId: 'tc_1', stream: 'stdout', chunkIndex: 0, text: 'first' },
    { callId: 'tc_1', stream: 'stdout', chunkIndex: 1, text: 'second' },
  ]
  const container = mount(chunks)
  const scroller = container.querySelector('[role="log"]') as HTMLElement
  const setHeight = stubScroll(scroller, 200)

  await update([...chunks, { callId: 'tc_1', stream: 'stdout', chunkIndex: 2, text: 'third' }])
  expect(scroller.scrollTop).toBe(100)

  await scroll(scroller, 20)
  setHeight(400)
  await update([...chunks, { callId: 'tc_1', stream: 'stdout', chunkIndex: 3, text: 'fourth' }])
  expect(scroller.scrollTop).toBe(20)

  await scroll(scroller, 300)
  setHeight(600)
  await update([...chunks, { callId: 'tc_1', stream: 'stdout', chunkIndex: 4, text: 'fifth' }])
  expect(scroller.scrollTop).toBe(500)
})
