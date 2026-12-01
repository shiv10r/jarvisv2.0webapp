import { afterEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { ChangesPanel } from './ChangesPanel'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const sample = [
  'diff --git a/src/app.ts b/src/app.ts',
  '--- a/src/app.ts',
  '+++ b/src/app.ts',
  '@@ -1,3 +1,4 @@',
  ' const a = 1',
  '-const b = 2',
  '+const b = 3',
  '+const d = 4',
].join('\n')

const markup = [
  'diff --git a/x.html b/x.html',
  '--- a/x.html',
  '+++ b/x.html',
  '@@ -1 +1 @@',
  '-old',
  '+<b>x</b>',
].join('\n')

let host: HTMLDivElement | undefined
let root: Root | undefined

function render(diff: string): HTMLDivElement {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => {
    root?.render(<ChangesPanel diff={diff} />)
  })
  return host
}

afterEach(() => {
  act(() => {
    root?.unmount()
  })
  host?.remove()
  host = undefined
  root = undefined
})

describe('ChangesPanel', () => {
  it('shows an empty state when the diff is empty', () => {
    const view = render('')
    expect(view.textContent).toContain('No changes yet')
    expect(view.querySelector('[data-role="diff-file"]')).toBeNull()
  })

  it('shows the file name, the +n/-n counts and the changed lines', () => {
    const view = render(sample)
    expect(view.textContent).toContain('src/app.ts')
    expect(view.textContent).toContain('+2')
    expect(view.textContent).toContain('-1')
    expect(view.textContent).toContain('const b = 3')
    expect(view.textContent).toContain('const d = 4')
  })

  it('renders markup as text and collapses the file on click', () => {
    const view = render(markup)
    const file = view.querySelector('[data-role="diff-file"]') as HTMLButtonElement
    expect(view.querySelector('b')).toBeNull()
    expect(view.textContent).toContain('<b>x</b>')
    expect(file.getAttribute('aria-expanded')).toBe('true')
    act(() => file.click())
    expect(file.getAttribute('aria-expanded')).toBe('false')
    expect(view.textContent).not.toContain('<b>x</b>')
  })
})
