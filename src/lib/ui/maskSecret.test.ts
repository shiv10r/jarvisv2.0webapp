import { test } from 'node:test'
import assert from 'node:assert/strict'
import { maskSecret } from './maskSecret.ts'

test('empty input stays empty', () => {
  assert.equal(maskSecret(''), '')
})

test('short secrets reveal nothing', () => {
  assert.equal(maskSecret('a'), '•')
  assert.equal(maskSecret('ab'), '••')
  assert.equal(maskSecret('abcd'), '••••')
})

test('the example reveals only the last four characters', () => {
  assert.equal(maskSecret('abcdefgh1234'), '••••1234')
})

test('five characters show one bullet and the last four', () => {
  assert.equal(maskSecret('abcde'), '•••••')
})

test('eight characters show four bullets and the last four', () => {
  assert.equal(maskSecret('abcdefgh'), '••••••••')
})

test('long secrets never return more than eight characters', () => {
  const masked = maskSecret('this-is-a-very-long-device-secret')
  assert.equal(masked, '••••cret')
  assert.ok(Array.from(masked).length <= 8)
})

test('unicode characters count as characters, not UTF-16 halves', () => {
  assert.equal(maskSecret('abc😀defg'), '••••••••')
})

test('non-string input never throws and reveals nothing', () => {
  assert.equal(maskSecret(undefined as unknown as string), '')
  assert.equal(maskSecret(null as unknown as string), '')
  assert.equal(maskSecret(42 as unknown as string), '')
})
