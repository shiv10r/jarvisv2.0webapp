import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modePills, defaultMode, isUpgrade, label } from './modeStore.ts'

test('pills follow the fixed order and enable only the listed modes', () => {
  const pills = modePills(['ask', 'code', 'build'])
  assert.deepEqual(pills.map((p) => p.mode), ['ask', 'code', 'build', 'owner'])
  assert.deepEqual(pills.map((p) => p.enabled), [true, true, true, false])
  assert.equal(pills[0].reason, '')
  assert.equal(pills[3].reason, 'Owner mode is not available on this device')
})

test('the default mode is the first allowed one in order', () => {
  assert.equal(defaultMode(['owner', 'code']), 'code')
})

test('nothing allowed disables every pill and falls back to ask', () => {
  assert.ok(modePills([]).every((p) => !p.enabled && p.reason.length > 0))
  assert.equal(defaultMode([]), 'ask')
})

test('the demo role sees only the demo mode, and upgrades only go forward', () => {
  assert.deepEqual(modePills([], 'demo'), [{ mode: 'demo', enabled: true, reason: '' }])
  assert.equal(defaultMode([], 'demo'), 'demo')
  assert.equal(isUpgrade('ask', 'build'), true)
  assert.equal(isUpgrade('owner', 'code'), false)
  assert.equal(isUpgrade('ask', 'ask'), false)
  assert.equal(label('build'), 'Build')
})
