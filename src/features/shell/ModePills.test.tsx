import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { ModePills } from './ModePills'
import { defaultMode, modePills } from './modeStore'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(props: Partial<Parameters<typeof ModePills>[0]> & { allowedModes: string[] }) {
  const onSelect = vi.fn()
  const onRequestUpgrade = vi.fn()
  const el = document.createElement('div')
  const root = createRoot(el)
  act(() => root.render(<ModePills current="ask" onSelect={onSelect} onRequestUpgrade={onRequestUpgrade} {...props} />))
  const pill = (m: string) => el.querySelector<HTMLButtonElement>(`[data-mode="${m}"]`)
  return { el, pill, onSelect, onRequestUpgrade, unmount: () => act(() => root.unmount()) }
}

describe('modeStore', () => {
  it('orders ask, code, build, owner and marks allowed ones', () => {
    expect(modePills(['build', 'ask', 'code']).map((p) => [p.mode, p.enabled])).toEqual([['ask', true], ['code', true], ['build', true], ['owner', false]])
  })
  it('default mode is the first allowed one', () => {
    expect(defaultMode(['code', 'build'])).toBe('code')
    expect(defaultMode([])).toBe('ask')
  })
  it('demo role shows only demo', () => {
    expect(modePills(['ask', 'code'], 'demo').map((p) => p.mode)).toEqual(['demo'])
    expect(defaultMode(['ask'], 'demo')).toBe('demo')
  })
})

describe('ModePills', () => {
  it('phone with ask, code, build: the owner pill is disabled and says why', () => {
    const { pill, unmount } = mount({ allowedModes: ['ask', 'code', 'build'] })
    expect(pill('owner')?.disabled).toBe(true)
    expect(pill('owner')?.getAttribute('aria-label')).toMatch(/not available/i)
    expect(pill('code')?.disabled).toBe(false)
    unmount()
  })
  it('clicking a disabled pill changes nothing', () => {
    const { pill, onSelect, onRequestUpgrade, unmount } = mount({ allowedModes: ['ask'] })
    act(() => pill('owner')?.click())
    expect(onSelect).not.toHaveBeenCalled()
    expect(onRequestUpgrade).not.toHaveBeenCalled()
    unmount()
  })
  it('switching to a higher mode asks for a tap instead of changing', () => {
    const { pill, onSelect, onRequestUpgrade, unmount } = mount({ allowedModes: ['ask', 'code', 'build'], current: 'ask' })
    act(() => pill('build')?.click())
    expect(onRequestUpgrade).toHaveBeenCalledWith('build')
    expect(onSelect).not.toHaveBeenCalled()
    unmount()
  })
  it('switching down or staying selects directly', () => {
    const { pill, onSelect, onRequestUpgrade, unmount } = mount({ allowedModes: ['ask', 'code', 'build'], current: 'build' })
    act(() => pill('ask')?.click())
    expect(onSelect).toHaveBeenCalledWith('ask')
    expect(onRequestUpgrade).not.toHaveBeenCalled()
    unmount()
  })
  it('demo role renders a single pill', () => {
    const { el, unmount } = mount({ allowedModes: ['ask'], role: 'demo', current: 'demo' })
    expect(el.querySelectorAll('button').length).toBe(1)
    expect(el.querySelector('[data-mode="demo"]')?.getAttribute('aria-pressed')).toBe('true')
    unmount()
  })
  it('marks the current pill as pressed', () => {
    const { pill, unmount } = mount({ allowedModes: ['ask', 'code'], current: 'code' })
    expect(pill('code')?.getAttribute('aria-pressed')).toBe('true')
    expect(pill('ask')?.getAttribute('aria-pressed')).toBe('false')
    unmount()
  })
})
