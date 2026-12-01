import { afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { HandsFreeView, type HandsFreeViewProps } from './HandsFreeView'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let host: HTMLDivElement | undefined
let root: Root | undefined

function render(props: Partial<HandsFreeViewProps> = {}) {
  const onExit = props.onExit ?? vi.fn()
  const all = { state: 'listening', caption: 'Hello there', needsScreen: false, ...props, onExit } as HandsFreeViewProps
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => {
    root?.render(<HandsFreeView {...all} />)
  })
  return { view: host, onExit }
}

afterEach(() => {
  act(() => {
    root?.unmount()
  })
  host?.remove()
  host = undefined
  root = undefined
})

describe('HandsFreeView', () => {
  it('shows the needs-a-screen banner and no confirm UI', () => {
    const { view } = render({ needsScreen: true })
    expect(view.textContent).toContain('Needs a screen')
    expect(view.querySelector('[data-role="approve"]')).toBeNull()
    expect(view.querySelector('[data-role="confirm"]')).toBeNull()
    expect(view.querySelectorAll('button')).toHaveLength(1)
  })

  it('shows a long caption with the ellipsis treatment', () => {
    const caption = 'A very long caption '.repeat(20).trim()
    const { view } = render({ caption })
    const captionEl = view.querySelector('[data-role="caption"]') as HTMLElement
    expect(captionEl.textContent).toBe(caption)
    expect(captionEl.className).toContain('caption')
    expect(captionEl.className).toContain('ellipsis')
    expect(captionEl.getAttribute('data-truncate')).toBe('ellipsis')
    expect(captionEl.getAttribute('title')).toBe(caption)
  })

  it('calls onExit when Exit is clicked', () => {
    const onExit = vi.fn()
    const { view } = render({ onExit })
    act(() => (view.querySelector('[data-role="exit"]') as HTMLButtonElement).click())
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('shows no banner and only the Exit button when no screen is needed', () => {
    const { view } = render({ needsScreen: false })
    expect(view.querySelector('[data-role="needs-screen"]')).toBeNull()
    const buttons = view.querySelectorAll('button')
    expect(buttons).toHaveLength(1)
    expect(buttons[0].textContent).toBe('Exit')
  })
})
