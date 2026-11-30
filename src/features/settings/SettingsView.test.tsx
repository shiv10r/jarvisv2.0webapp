import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { SettingsView } from './SettingsView'

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function mount(props: Parameters<typeof SettingsView>[0]) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  act(() => createRoot(el).render(<SettingsView {...props} />))
  return (role: string) => el.querySelector(`[data-role="${role}"]`)?.textContent ?? ''
}

it('shows the token masked, never in full', () => {
  const get = mount({ showRunners: false, baseUrl: 'http://api', token: 'owner-secret-abcdef1234', deviceId: 'web_abc123' })
  expect(get('token')).toBe('••••1234')
  expect(document.body.textContent).not.toContain('owner-secret')
})

it('says when nobody is signed in, and cleans the origins list', () => {
  const get = mount({ showRunners: false, baseUrl: 'http://api', token: '', deviceId: 'web_abc123', origins: 'https://a.com/, javascript:x, *, https://a.com' })
  expect(get('token')).toBe('Not signed in')
  expect(get('origins')).toBe('https://a.com')
})

it('flags a device id the server would refuse', () => {
  const get = mount({ showRunners: false, baseUrl: 'http://api', token: '', deviceId: 'a b' })
  expect(get('device')).toContain('not a valid device id')
})
