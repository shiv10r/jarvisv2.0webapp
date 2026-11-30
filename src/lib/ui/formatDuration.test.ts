import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatDuration } from './formatDuration.ts'

test('subsecond values use one decimal and drop a trailing .0', () => {
  assert.equal(formatDuration(0), '0s')
  assert.equal(formatDuration(50), '0.1s')
  assert.equal(formatDuration(400), '0.4s')
  assert.equal(formatDuration(999), '1s')
})

test('values under a minute use seconds with one decimal', () => {
  assert.equal(formatDuration(1000), '1s')
  assert.equal(formatDuration(6120), '6.1s')
  assert.equal(formatDuration(12500), '12.5s')
  assert.equal(formatDuration(59999), '60s')
})

test('values under an hour use minutes and whole seconds', () => {
  assert.equal(formatDuration(60000), '1m')
  assert.equal(formatDuration(125000), '2m 5s')
  assert.equal(formatDuration(119999), '1m 59s')
  assert.equal(formatDuration(3599999), '59m 59s')
})

test('an hour or more uses hours and whole minutes', () => {
  assert.equal(formatDuration(3600000), '1h')
  assert.equal(formatDuration(3780000), '1h 3m')
  assert.equal(formatDuration(7200000), '2h')
})

test('zero seconds and minutes are omitted from longer values', () => {
  assert.equal(formatDuration(120000), '2m')
  assert.equal(formatDuration(3600000), '1h')
})

test('negative, NaN and infinite values return the documented fallback', () => {
  assert.equal(formatDuration(-1), '0s')
  assert.equal(formatDuration(-100000), '0s')
  assert.equal(formatDuration(NaN), '0s')
  assert.equal(formatDuration(Infinity), '0s')
  assert.equal(formatDuration(-Infinity), '0s')
})

test('bad input never throws', () => {
  assert.doesNotThrow(() => formatDuration(NaN))
  assert.doesNotThrow(() => formatDuration(Infinity))
  assert.doesNotThrow(() => formatDuration(-1))
})
