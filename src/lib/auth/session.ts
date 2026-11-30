// The owner token and the device id. Both live in this browser only. Storage can be blocked (private windows): every access is guarded.

const TOKEN_KEY = 'jarvis.token'
const DEVICE_KEY = 'jarvis.device'

export function getToken(): string {
  try { return localStorage.getItem(TOKEN_KEY) ?? '' } catch { return '' }
}

export function setToken(token: string): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token.trim())
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* not persisted: the token stays in memory for this tab only via the caller */ }
}

/** A stable random id for this browser, sent as X-Device-Id. The server decides whether the device is trusted; the browser cannot claim it. */
export function getDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_KEY)
    if (existing) return existing
    const id = 'web_' + crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    localStorage.setItem(DEVICE_KEY, id)
    return id
  } catch { return 'web_unsaved' }
}

const CONVERSATION_KEY = 'jarvis.conversation'
let memoryConversation = '' // used only when session storage is blocked

function newConversationId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return 'c_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** One id per browser tab: runs that share it share the assistant's short-term memory. */
export function getConversationId(): string {
  try {
    const existing = sessionStorage.getItem(CONVERSATION_KEY)
    if (existing) return existing
    const id = newConversationId()
    sessionStorage.setItem(CONVERSATION_KEY, id)
    return id
  } catch {
    if (!memoryConversation) memoryConversation = newConversationId()
    return memoryConversation
  }
}

/** "New chat": the next request starts with a fresh memory. */
export function resetConversation(): void {
  memoryConversation = ''
  try { sessionStorage.removeItem(CONVERSATION_KEY) } catch { /* nothing stored */ }
}

const SECRET_KEY = 'jarvis.devicesecret'

/** The per-device secret the owner configured on the server for this browser's device id. Optional; without it the device stays untrusted. */
export function getDeviceSecret(): string {
  try { return localStorage.getItem(SECRET_KEY) ?? '' } catch { return '' }
}

export function setDeviceSecret(secret: string): void {
  try {
    if (secret) localStorage.setItem(SECRET_KEY, secret.trim())
    else localStorage.removeItem(SECRET_KEY)
  } catch { /* not persisted */ }
}

/** Headers for every API call. No token means no Authorization header (the server's demo mode answers or refuses). */
export function authHeaders(token: string = getToken()): Record<string, string> {
  const h: Record<string, string> = { 'X-Device-Id': getDeviceId() }
  const secret = getDeviceSecret()
  if (secret) h['X-Device-Secret'] = secret
  if (token) h.Authorization = `Bearer ${token}`
  return h
}
