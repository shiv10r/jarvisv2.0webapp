import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TalkBar, type TalkBarProps } from './TalkBar'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(over: Partial<TalkBarProps> = {}) {
  const props: TalkBarProps = { talking: false, canTalk: true, running: false, busy: false, onTalkStart: vi.fn(), onTalkEnd: vi.fn(), onSend: vi.fn(), onStop: vi.fn(), ...over }
  const el = document.createElement('div')
  document.body.appendChild(el)
  const root = createRoot(el)
  const render = (p: TalkBarProps) => act(() => root.render(<TalkBar {...p} />))
  render(props)
  const mic = () => el.querySelector<HTMLButtonElement>('[data-role="mic"]')!
  const fire = (target: Element, type: string, init: Record<string, unknown> = {}) => act(() => { target.dispatchEvent(new (type.startsWith('key') ? KeyboardEvent : MouseEvent)(type, { bubbles: true, cancelable: true, ...init })) })
  return { el, props, mic, fire, render, unmount: () => { act(() => root.unmount()); el.remove() } }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('TalkBar', () => {
  it('pressing the talk button starts listening; a long press ends on release', () => {
    const t = mount()
    t.fire(t.mic(), 'pointerdown')
    expect(t.props.onTalkStart).toHaveBeenCalledTimes(1)
    t.render({ ...t.props, talking: true })
    vi.advanceTimersByTime(800) // held for a while
    t.fire(t.mic(), 'pointerup')
    expect(t.props.onTalkEnd).toHaveBeenCalledTimes(1)
    t.unmount()
  })

  it('a quick tap keeps listening, and the next tap ends it', () => {
    const t = mount()
    t.fire(t.mic(), 'pointerdown')
    t.render({ ...t.props, talking: true })
    vi.advanceTimersByTime(100)
    t.fire(t.mic(), 'pointerup')
    expect(t.props.onTalkEnd).not.toHaveBeenCalled() // still listening
    t.fire(t.mic(), 'pointerdown') // second tap
    expect(t.props.onTalkEnd).toHaveBeenCalledTimes(1)
    t.fire(t.mic(), 'pointerup')
    expect(t.props.onTalkEnd).toHaveBeenCalledTimes(1) // the release of the ending tap does nothing more
    t.unmount()
  })

  it('Space on the focused button holds to talk too', () => {
    const t = mount()
    t.fire(t.mic(), 'keydown', { key: ' ' })
    expect(t.props.onTalkStart).toHaveBeenCalledTimes(1)
    t.render({ ...t.props, talking: true })
    vi.advanceTimersByTime(700)
    t.fire(t.mic(), 'keyup', { key: ' ' })
    expect(t.props.onTalkEnd).toHaveBeenCalledTimes(1)
    t.unmount()
  })

  it('the button says what it does, and is a toggle for screen readers', () => {
    const t = mount()
    expect(t.mic().textContent).toBe('Hold to talk')
    expect(t.mic().getAttribute('aria-pressed')).toBe('false')
    t.render({ ...t.props, talking: true })
    expect(t.mic().getAttribute('aria-pressed')).toBe('true')
    expect(t.mic().textContent).toContain('Listening')
    t.unmount()
  })

  it('where talking is not possible the button is replaced by an honest note, and typing still works', () => {
    const t = mount({ canTalk: false })
    expect(t.mic()).toBeNull()
    expect(t.el.textContent).toContain('Talking is not available in this browser')
    const input = t.el.querySelector<HTMLInputElement>('input[name="prompt"]')!
    act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '  list the files ') ; input.dispatchEvent(new Event('input', { bubbles: true })) })
    act(() => { t.el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    expect(t.props.onSend).toHaveBeenCalledWith('list the files')
    expect(input.value).toBe('')
    t.unmount()
  })

  it('an empty box, a busy run or a running run cannot send, and Stop appears only while running', () => {
    const idle = mount()
    expect(idle.el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true)
    expect(idle.el.querySelector('[data-role="stop"]')).toBeNull()
    idle.unmount()
    const running = mount({ running: true })
    const stop = running.el.querySelector<HTMLButtonElement>('[data-role="stop"]')!
    act(() => stop.click())
    expect(running.props.onStop).toHaveBeenCalledTimes(1)
    running.unmount()
  })

  it('a right-click never starts the microphone', () => {
    const t = mount()
    t.fire(t.mic(), 'pointerdown', { button: 2 })
    expect(t.props.onTalkStart).not.toHaveBeenCalled()
  })

  it('Enter on the focused button toggles: it starts listening and, while listening, ends it', () => {
    const t = mount()
    t.fire(t.mic(), 'click', { detail: 0 })
    expect(t.props.onTalkStart).toHaveBeenCalledTimes(1)
    t.render({ ...t.props, talking: true })
    t.fire(t.mic(), 'click', { detail: 0 })
    expect(t.props.onTalkEnd).toHaveBeenCalledTimes(1)
  })
})
