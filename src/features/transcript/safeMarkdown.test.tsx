import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { SafeMarkdown } from './SafeMarkdown'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let active: { root: Root; host: HTMLDivElement } | null = null

function renderMarkdown(source: string) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  active = { root, host }
  act(() => root.render(<SafeMarkdown source={source} />))
  return host
}

afterEach(() => {
  if (!active) return
  const { root, host } = active
  act(() => root.unmount())
  host.remove()
  active = null
})

describe('SafeMarkdown', () => {
  it('renders a script tag as inert text', () => {
    const host = renderMarkdown('<script>alert(1)</script>')
    expect(host.querySelector('script')).toBeNull()
    expect(host.textContent).toContain('<script>alert(1)</script>')
  })

  it('drops a javascript link href', () => {
    const host = renderMarkdown('[x](javascript:alert(1))')
    expect(host.querySelector('a')?.hasAttribute('href')).toBe(false)
    expect(host.textContent).toContain('x')
  })

  it('shows an image as a link and never loads it', () => {
    const host = renderMarkdown('![x](http://evil/p.png)')
    expect(host.querySelector('img')).toBeNull()
    expect(host.querySelector('a[href="http://evil/p.png"]')).not.toBeNull()
    expect(host.textContent).toContain('x')
  })

  it('renders bold and lists', () => {
    const host = renderMarkdown('**bold**\n\n- one\n- two')
    expect(host.querySelector('strong')?.textContent).toBe('bold')
    expect(host.querySelectorAll('li').length).toBe(2)
  })

  it('keeps an https link with a safe rel', () => {
    const host = renderMarkdown('[x](https://example.com/a)')
    const link = host.querySelector('a[href="https://example.com/a"]')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('keeps an http link with a safe rel', () => {
    const host = renderMarkdown('[x](http://example.com/a)')
    const link = host.querySelector('a[href="http://example.com/a"]')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('keeps a mailto link with a safe rel', () => {
    const host = renderMarkdown('[mail](mailto:a@example.com)')
    const link = host.querySelector('a[href="mailto:a@example.com"]')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('drops a data link and renders code as text', () => {
    const host = renderMarkdown('[x](data:text/html,hi)\n\n`alert(1)`')
    expect(host.querySelector('a')?.hasAttribute('href')).toBe(false)
    expect(host.querySelector('code')?.textContent).toBe('alert(1)')
  })
})
