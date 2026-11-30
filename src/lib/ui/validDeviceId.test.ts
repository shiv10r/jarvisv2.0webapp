import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validDeviceId } from './validDeviceId.ts'

test('the shortest valid id has three characters', () => {
  assert.equal(validDeviceId('abc'), true)
  assert.equal(validDeviceId('123'), true)
  assert.equal(validDeviceId('a1_'), true)
})

test('a forty character id is valid', () => {
  assert.equal(validDeviceId('a'.repeat(40)), true)
  assert.equal(validDeviceId(`a${'b'.repeat(38)}9`), true)
})

test('two and forty-one character ids are invalid', () => {
  assert.equal(validDeviceId('ab'), false)
  assert.equal(validDeviceId('12'), false)
  assert.equal(validDeviceId('a'.repeat(41)), false)
})

test('dashes and underscores are allowed after the first character', () => {
  assert.equal(validDeviceId('a-b'), true)
  assert.equal(validDeviceId('a_b'), true)
  assert.equal(validDeviceId('dev_id-01'), true)
})

test('the first character must be a letter or digit', () => {
  assert.equal(validDeviceId('-ab'), false)
  assert.equal(validDeviceId('_ab'), false)
  assert.equal(validDeviceId(' ab'), false)
})

test('a trailing newline is rejected', () => {
  assert.equal(validDeviceId('abc\n'), false)
  assert.equal(validDeviceId(`${'a'.repeat(39)}\n`), false)
})

test('spaces are rejected', () => {
  assert.equal(validDeviceId('ab c'), false)
  assert.equal(validDeviceId(' abc'), false)
  assert.equal(validDeviceId('abc '), false)
})

test('unicode letters are rejected', () => {
  assert.equal(validDeviceId('aé'), false)
  assert.equal(validDeviceId('éab'), false)
  assert.equal(validDeviceId('a中'), false)
})

test('non-string input returns false', () => {
  assert.equal(validDeviceId(undefined as unknown as string), false)
  assert.equal(validDeviceId(null as unknown as string), false)
  assert.equal(validDeviceId(123 as unknown as string), false)
  assert.equal(validDeviceId({} as unknown as string), false)
  assert.equal(validDeviceId(['abc'] as unknown as string), false)
})

test('bad input never throws', () => {
  assert.doesNotThrow(() => validDeviceId(undefined as unknown as string))
  assert.doesNotThrow(() => validDeviceId(null as unknown as string))
  assert.doesNotThrow(() => validDeviceId('abc\n'))
  assert.doesNotThrow(() => validDeviceId('é'))
})
