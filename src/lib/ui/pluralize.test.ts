import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pluralize } from './pluralize.ts'

test('exactly one uses the singular word and keeps the number', () => {
  assert.equal(pluralize(1, 'run'), '1 run')
  assert.equal(pluralize(1, 'child', 'children'), '1 child')
})

test('zero and whole plural counts use the default plural', () => {
  assert.equal(pluralize(0, 'run'), '0 runs')
  assert.equal(pluralize(2, 'run'), '2 runs')
  assert.equal(pluralize(3, 'run'), '3 runs')
})

test('a supplied plural word is used for every count except one', () => {
  assert.equal(pluralize(3, 'child', 'children'), '3 children')
  assert.equal(pluralize(0, 'child', 'children'), '0 children')
  assert.equal(pluralize(2, 'person', 'people'), '2 people')
})

test('negative counts keep the number and use the plural word', () => {
  assert.equal(pluralize(-1, 'run'), '-1 runs')
  assert.equal(pluralize(-3, 'child', 'children'), '-3 children')
})

test('non-integer counts keep the number and use the plural word', () => {
  assert.equal(pluralize(1.5, 'run'), '1.5 runs')
  assert.equal(pluralize(0.5, 'run'), '0.5 runs')
  assert.equal(pluralize(2.25, 'child', 'children'), '2.25 children')
})

test('an explicitly supplied empty plural is used as given', () => {
  assert.equal(pluralize(3, 'fish', ''), '3 ')
  assert.equal(pluralize(0, 'fish', ''), '0 ')
})

test('non-finite counts fall back to zero with the plural word', () => {
  assert.equal(pluralize(NaN, 'run'), '0 runs')
  assert.equal(pluralize(Infinity, 'run'), '0 runs')
  assert.equal(pluralize(-Infinity, 'child', 'children'), '0 children')
})

test('bad runtime arguments fall back to zero and an item label', () => {
  assert.equal(pluralize(undefined as unknown as number, 'run'), '0 runs')
  assert.equal(pluralize(null as unknown as number, 'run'), '0 runs')
  assert.equal(pluralize('2' as unknown as number, 'run'), '0 runs')
  assert.equal(pluralize(1, null as unknown as string), '1 item')
  assert.equal(pluralize(2, undefined as unknown as string), '2 items')
  assert.equal(pluralize(2, 'run', null as unknown as string), '2 runs')
})

test('bad input never throws', () => {
  assert.doesNotThrow(() => pluralize(NaN, 'run'))
  assert.doesNotThrow(() => pluralize(Infinity, 'run'))
  assert.doesNotThrow(() => pluralize(undefined as unknown as number, 'run'))
  assert.doesNotThrow(() => pluralize(1, null as unknown as string))
  assert.doesNotThrow(() => pluralize(2, 'run', null as unknown as string))
})
