import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { registerServiceWorker } from './register.ts'

let listeners: Record<string, () => void> = {}
let registered: string[] = []
let rejectRegister = false
let originalNavigator: PropertyDescriptor | undefined

const tick = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  listeners = {}
  registered = []
  rejectRegister = false
  ;(globalThis as Record<string, unknown>).window = {
    addEventListener(type: string, fn: () => void) { listeners[type] = fn },
  }
  originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      serviceWorker: {
        register(url: string) {
          registered.push(url)
          return rejectRegister ? Promise.reject(new Error('blocked')) : Promise.resolve({})
        },
      },
    },
  })
})

afterEach(() => {
  delete (globalThis as Record<string, unknown>).window
  if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
})

test('in production it registers the service worker once the page has loaded', async () => {
  registerServiceWorker({ PROD: true })
  assert.equal(typeof listeners.load, 'function')
  listeners.load()
  await tick()
  assert.deepEqual(registered, ['/sw.js'])
})

test('a failed registration is swallowed so the app keeps working', async () => {
  rejectRegister = true
  registerServiceWorker({ PROD: true })
  assert.doesNotThrow(() => listeners.load())
  await tick()
  assert.deepEqual(registered, ['/sw.js'])
})

test('development and browsers without a service worker do nothing', () => {
  registerServiceWorker({ PROD: false })
  assert.equal(listeners.load, undefined)
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} })
  registerServiceWorker({ PROD: true })
  assert.equal(listeners.load, undefined)
})
