import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { PreviewLinks } from './PreviewLinks'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(tools: Array<{ tool: string; phase: string; summary?: string }>) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  act(() => createRoot(el).render(<PreviewLinks baseUrl="http://api:5081" tools={tools} />))
  return el
}

it('shows nothing until a web file was written', () => {
  expect(mount([{ tool: 'fs.write', phase: 'done', summary: 'wrote 5 bytes to notes/README.md' }]).querySelector('[data-role="preview"]')).toBeNull()
})

it('offers a new-tab button for each built page', () => {
  const el = mount([{ tool: 'fs.write', phase: 'done', summary: 'wrote 50 bytes to dash/index.html' }])
  const a = el.querySelector('a') as HTMLAnchorElement
  expect(a.href).toBe('http://api:5081/preview/dash/index.html')
  expect(a.target).toBe('_blank')
  expect(a.rel).toContain('noopener')
  expect(el.textContent).toContain('Your app is ready')
})
