import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatBytes } from './formatBytes.ts'

test('small sizes stay as whole bytes', () => {
  assert.equal(formatBytes(0), '0 B')
  assert.equal(formatBytes(1), '1 B')
  assert.equal(formatBytes(512), '512 B')
  assert.equal(formatBytes(1023), '1023 B')
})

test('kilobytes use 1024 steps and keep one decimal', () => {
  assert.equal(formatBytes(1024), '1.0 KB')
  assert.equal(formatBytes(1536), '1.5 KB')
  assert.equal(formatBytes(2048), '2.0 KB')
})

test('megabytes use 1024 steps and keep one decimal', () => {
  assert.equal(formatBytes(1048576), '1.0 MB')
  assert.equal(formatBytes(2097152), '2.0 MB')
  assert.equal(formatBytes(5242880), '5.0 MB')
})

test('gigabytes use 1024 steps and keep one decimal', () => {
  assert.equal(formatBytes(1073741824), '1.0 GB')
  assert.equal(formatBytes(2147483648), '2.0 GB')
})

test('sizes above a terabyte remain in gigabytes', () => {
  assert.equal(formatBytes(1099511627776), '1024.0 GB')
})

test('negative, NaN and infinite values return the documented fallback', () => {
  assert.equal(formatBytes(-1), '0 B')
  assert.equal(formatBytes(-1048576), '0 B')
  assert.equal(formatBytes(NaN), '0 B')
  assert.equal(formatBytes(Infinity), '0 B')
  assert.equal(formatBytes(-Infinity), '0 B')
})

test('bad input never throws', () => {
  assert.doesNotThrow(() => formatBytes(NaN))
  assert.doesNotThrow(() => formatBytes(Infinity))
  assert.doesNotThrow(() => formatBytes(-1))
})
