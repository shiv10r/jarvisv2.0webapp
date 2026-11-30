import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authHeaders, getConversationId, getDeviceId, getDeviceSecret, getToken, resetConversation, setDeviceSecret, setToken } from './session'

describe('session', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('stores and reads the token, trimmed, and clears it', () => {
    setToken('  secret-token  ')
    expect(getToken()).toBe('secret-token')
    setToken('')
    expect(getToken()).toBe('')
  })

  it('creates one stable device id and keeps it', () => {
    const a = getDeviceId()
    expect(a).toMatch(/^web_[0-9a-f]{12}$/)
    expect(getDeviceId()).toBe(a)
  })

  it('headers carry the bearer token and the device id, and never a trust claim', () => {
    const h = authHeaders('abc')
    expect(h.Authorization).toBe('Bearer abc')
    expect(h['X-Device-Id']).toBeTruthy()
    expect(Object.keys(h).some((k) => /trust|kind/i.test(k))).toBe(false)
  })

  it('sends the device secret only when one is stored, and clears it', () => {
    expect(authHeaders('t')['X-Device-Secret']).toBeUndefined()
    setDeviceSecret('  s3cret ')
    expect(getDeviceSecret()).toBe('s3cret')
    expect(authHeaders('t')['X-Device-Secret']).toBe('s3cret')
    setDeviceSecret('')
    expect(authHeaders('t')['X-Device-Secret']).toBeUndefined()
  })

  it('keeps one conversation id per tab until a new chat starts', () => {
    sessionStorage.clear()
    const a = getConversationId()
    expect(a).toMatch(/^c_[0-9a-f]{24}$/)
    expect(getConversationId()).toBe(a)
    resetConversation()
    expect(getConversationId()).not.toBe(a)
  })

  it('still gives a stable id when session storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    resetConversation()
    const a = getConversationId()
    expect(getConversationId()).toBe(a)
  })

  it('no token means no Authorization header', () => {
    expect(authHeaders('').Authorization).toBeUndefined()
  })

  it('works when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    expect(getToken()).toBe('')
    expect(() => setToken('x')).not.toThrow()
    expect(getDeviceId()).toBe('web_unsaved')
    expect(authHeaders('t').Authorization).toBe('Bearer t')
  })
})
