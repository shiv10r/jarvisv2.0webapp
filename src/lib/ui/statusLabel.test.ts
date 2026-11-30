import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statusLabel } from './statusLabel.ts'

test('terminal statuses map to their labels and tones', () => {
  assert.deepEqual(statusLabel('succeeded'), { text: 'Done', tone: 'ok' })
  assert.deepEqual(statusLabel('failed'), { text: 'Failed', tone: 'bad' })
})

test('active statuses map to their labels and tones', () => {
  assert.deepEqual(statusLabel('running'), { text: 'Working', tone: 'busy' })
  assert.deepEqual(statusLabel('queued'), { text: 'Waiting', tone: 'busy' })
})

test('stopped statuses map to their labels and tones', () => {
  assert.deepEqual(statusLabel('cancelled'), { text: 'Stopped', tone: 'muted' })
  assert.deepEqual(statusLabel('denied'), { text: 'Denied', tone: 'bad' })
})

test('unknown, empty and missing statuses use the calm fallback', () => {
  for (const status of ['unknown', '', 'SUCCEEDED', ' succeeded ', 'pending']) {
    assert.deepEqual(statusLabel(status), { text: 'Unknown', tone: 'muted' })
  }
  assert.deepEqual(statusLabel(undefined), { text: 'Unknown', tone: 'muted' })
})

test('inherited property names are never treated as statuses', () => {
  for (const status of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf', 'prototype']) {
    assert.deepEqual(statusLabel(status), { text: 'Unknown', tone: 'muted' })
  }
})

test('non-string input returns the fallback', () => {
  const badInputs: unknown[] = [null, 1, true, {}, [], NaN, Symbol('x')]
  for (const value of badInputs) {
    assert.deepEqual(statusLabel(value as string), { text: 'Unknown', tone: 'muted' })
  }
})

test('bad input never throws', () => {
  const nullProto = Object.create(null)
  const hostile = { toString() { throw new Error('no') } }
  assert.doesNotThrow(() => statusLabel('constructor'))
  assert.doesNotThrow(() => statusLabel(nullProto as string))
  assert.doesNotThrow(() => statusLabel(hostile as unknown as string))
  assert.doesNotThrow(() => statusLabel(undefined))
})
