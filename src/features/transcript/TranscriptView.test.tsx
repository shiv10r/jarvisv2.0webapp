import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { TranscriptView, type Turn } from './TranscriptView'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let active: { root: Root; host: HTMLDivElement } | null = null

function renderTranscript(turns: Turn[]) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  active = { root, host }
  act(() => root.render(<TranscriptView turns={turns} />))
  return host
}

function expandFirstDetail(host: HTMLElement) {
  const toggle = host.querySelector('button')
  expect(toggle).not.toBeNull()
  act(() => toggle?.click())
}

afterEach(() => {
  if (!active) return
  const { root, host } = active
  act(() => root.unmount())
  host.remove()
  active = null
})

describe('TranscriptView', () => {
  it('renders the user text and the Jarvis spoken line', () => {
    const host = renderTranscript([
      { id: 'u1', role: 'user', text: 'Run the tests' },
      {
        id: 'j1',
        role: 'jarvis',
        spoken: 'One test failed in the login form.',
        markdown: '**1 failed**: `login.test.ts` expects 2.',
      },
    ])

    expect(host.textContent).toContain('Run the tests')
    expect(host.textContent).toContain('One test failed in the login form.')
  })

  it('keeps the Jarvis markdown detail collapsed by default and expands it on tap', () => {
    const host = renderTranscript([
      { id: 'j1', role: 'jarvis', spoken: 'Done.', markdown: '**All tests passed**' },
    ])

    expect(host.querySelector('button')?.getAttribute('aria-expanded')).toBe('false')
    expect(host.textContent).not.toContain('All tests passed')

    expandFirstDetail(host)

    expect(host.querySelector('button')?.getAttribute('aria-expanded')).toBe('true')
    expect(host.textContent).toContain('All tests passed')
  })

  it('shows a script tag in markdown as inert text', () => {
    const host = renderTranscript([
      { id: 'j1', role: 'jarvis', spoken: 'Done.', markdown: '<script>alert(1)</script>' },
    ])

    expandFirstDetail(host)

    expect(host.querySelector('script')).toBeNull()
    expect(host.textContent).toContain('<script>alert(1)</script>')
  })

  it('sets rel on citation links in markdown', () => {
    const host = renderTranscript([
      {
        id: 'j1',
        role: 'jarvis',
        spoken: 'See the source.',
        markdown: '[Source](https://example.com/source)',
      },
    ])

    expandFirstDetail(host)

    expect(
      host.querySelector('a[href="https://example.com/source"]')?.getAttribute('rel'),
    ).toBe('noopener noreferrer')
  })
})
