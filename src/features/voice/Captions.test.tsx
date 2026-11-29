import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { Captions } from './Captions'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function render(props: { partial: string; final: string; lowConfidenceWords: string[] }) {
  const el = document.createElement('div')
  const root = createRoot(el)
  act(() => root.render(<Captions {...props} />))
  return { el, unmount: () => act(() => root.unmount()) }
}

describe('Captions', () => {
  it('shows a partial transcript, marked as partial', () => {
    const { el, unmount } = render({ partial: 'run the te', final: '', lowConfidenceWords: [] })
    const p = el.querySelector('[data-role="partial"]')
    expect(p?.textContent).toBe('run the te')
    expect(el.querySelector('[data-role="final"]')).toBeNull()
    unmount()
  })

  it('marks low-confidence words with data-low and nothing else', () => {
    const { el, unmount } = render({ partial: '', final: 'please delete the old logs', lowConfidenceWords: ['delete'] })
    const low = el.querySelectorAll('[data-low]')
    expect(low.length).toBe(1)
    expect(low[0].textContent).toBe('delete')
    expect(el.textContent).toBe('please delete the old logs')
    unmount()
  })

  it('matches low-confidence words ignoring case and punctuation', () => {
    const { el, unmount } = render({ partial: '', final: 'Delete, then PUSH.', lowConfidenceWords: ['delete', 'push'] })
    expect(Array.from(el.querySelectorAll('[data-low]')).map((n) => n.textContent)).toEqual(['Delete,', 'PUSH.'])
    unmount()
  })

  it('renders HTML in the text as plain text', () => {
    const { el, unmount } = render({ partial: '', final: '<img src=x onerror=alert(1)> <b>hi</b>', lowConfidenceWords: [] })
    expect(el.querySelector('img')).toBeNull()
    expect(el.querySelector('b')).toBeNull()
    expect(el.textContent).toBe('<img src=x onerror=alert(1)> <b>hi</b>')
    unmount()
  })

  it('renders nothing when both texts are empty', () => {
    const { el, unmount } = render({ partial: '', final: '', lowConfidenceWords: ['delete'] })
    expect(el.innerHTML).toBe('')
    unmount()
  })
})
