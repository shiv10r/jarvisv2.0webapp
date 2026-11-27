import { test } from 'node:test'
import assert from 'node:assert/strict'
import { percentile, summarize } from './stats.ts'

test('median of an odd list, unsorted input', () => assert.equal(percentile([5, 1, 3, 2, 4], 50), 3))
test('nearest rank p40', () => assert.equal(percentile([15, 20, 35, 40, 50], 40), 20))
test('p100 is the max', () => assert.equal(percentile([3, 9, 1], 100), 9))
test('p0 is the min', () => assert.equal(percentile([3, 9, 1], 0), 1))
test('single value', () => assert.equal(percentile([7], 95), 7))
test('does not mutate the input', () => {
  const a = [3, 1, 2]
  percentile(a, 50)
  assert.deepEqual(a, [3, 1, 2])
})
test('empty list throws RangeError', () => assert.throws(() => percentile([], 50), RangeError))
test('p out of range throws RangeError', () => {
  assert.throws(() => percentile([1], 101), RangeError)
  assert.throws(() => percentile([1], -1), RangeError)
  assert.throws(() => percentile([1], Number.NaN), RangeError)
})
test('summarize four values', () => {
  assert.deepEqual(summarize([100, 200, 300, 400]), { count: 4, mean: 250, p50: 200, p95: 400, max: 400 })
})
test('summarize empty list is all zeros', () => {
  assert.deepEqual(summarize([]), { count: 0, mean: 0, p50: 0, p95: 0, max: 0 })
})
test('summarize unsorted decimals', () => {
  assert.deepEqual(summarize([1.5, 0.5]), { count: 2, mean: 1, p50: 0.5, p95: 1.5, max: 1.5 })
})
