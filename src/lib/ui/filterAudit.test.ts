import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterAudit } from './filterAudit.ts'

type Entry = { at: string; decision: string; tool: string }

const entry = (at: string, decision: string, tool: string): Entry => ({ at, decision, tool })

test('sorts entries newest first by at', () => {
  const entries = [
    entry('2026-01-01T00:00:00Z', 'allow', 'fs.read'),
    entry('2026-03-01T00:00:00Z', 'deny', 'fs.write'),
    entry('2026-02-01T00:00:00Z', 'allow', 'fs.list'),
  ]
  assert.deepEqual(filterAudit(entries), [entries[1], entries[2], entries[0]])
})

test('invalid times are placed last in their original order', () => {
  const bad1 = entry('yesterday', 'allow', 'a')
  const bad2 = entry('2026-13-45', 'deny', 'b')
  const entries = [
    bad1,
    entry('2026-02-01T00:00:00Z', 'allow', 'c'),
    bad2,
    entry('2026-05-01T00:00:00Z', 'deny', 'd'),
    entry('', 'allow', 'e'),
  ]
  assert.deepEqual(filterAudit(entries), [entries[3], entries[1], bad1, bad2, entries[4]])
})

test('decision filter matches exactly', () => {
  const entries = [
    entry('2026-01-01T00:00:00Z', 'allow', 'a'),
    entry('2026-02-01T00:00:00Z', 'allowed', 'b'),
    entry('2026-03-01T00:00:00Z', 'deny', 'c'),
    entry('2026-04-01T00:00:00Z', '', 'd'),
  ]
  assert.deepEqual(filterAudit(entries, { decision: 'allow' }), [entries[0]])
  assert.deepEqual(filterAudit(entries, { decision: '' }), [entries[3]])
  assert.deepEqual(filterAudit(entries, { decision: 'ALLOW' }), [])
})

test('tool filter is a case-insensitive substring match', () => {
  const entries = [
    entry('2026-01-01T00:00:00Z', 'allow', 'MCP.Notes.Search'),
    entry('2026-02-01T00:00:00Z', 'allow', 'fs.write'),
    entry('2026-03-01T00:00:00Z', 'allow', 'mcp.notes.read'),
  ]
  assert.deepEqual(filterAudit(entries, { tool: 'NOTES' }), [entries[2], entries[0]])
  assert.deepEqual(filterAudit(entries, { tool: 'Fs.' }), [entries[1]])
  assert.deepEqual(filterAudit(entries, { tool: 'missing' }), [])
})

test('filters, sorting and limit apply together', () => {
  const entries = [
    entry('2026-01-01T00:00:00Z', 'allow', 'mcp.notes.a'),
    entry('2026-04-01T00:00:00Z', 'deny', 'mcp.notes.b'),
    entry('2026-02-01T00:00:00Z', 'allow', 'fs.read'),
    entry('2026-03-01T00:00:00Z', 'allow', 'mcp.notes.c'),
  ]
  assert.deepEqual(filterAudit(entries, { decision: 'allow', tool: 'notes', limit: 1 }), [entries[3]])
})

test('default limit keeps the newest 100 entries', () => {
  const entries = Array.from({ length: 150 }, (_, i) => entry(new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(), 'allow', 'a'))
  const result = filterAudit(entries)
  assert.equal(result.length, 100)
  assert.deepEqual(result[0], entries[149])
  assert.deepEqual(result[99], entries[50])
})

test('limit is clamped to 0 and 1000', () => {
  const entries = Array.from({ length: 1005 }, (_, i) => entry(new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(), 'allow', 'a'))
  assert.deepEqual(filterAudit(entries, { limit: -5 }), [])
  assert.deepEqual(filterAudit(entries, { limit: 0 }), [])
  assert.equal(filterAudit(entries, { limit: 5000 }).length, 1000)
  assert.equal(filterAudit(entries, { limit: 2 }).length, 2)
})

test('empty input returns an empty array', () => {
  assert.deepEqual(filterAudit([]), [])
  assert.deepEqual(filterAudit([], { decision: 'allow', tool: 'a', limit: 5 }), [])
})

test('input array and entries are not modified', () => {
  const entries = [
    Object.freeze(entry('2026-01-01T00:00:00Z', 'allow', 'a')),
    Object.freeze(entry('2026-02-01T00:00:00Z', 'deny', 'b')),
  ]
  const frozen = Object.freeze([...entries])
  const snapshot = [...frozen]
  const result = filterAudit(frozen)
  assert.notStrictEqual(result, frozen)
  assert.deepEqual(result, [entries[1], entries[0]])
  assert.deepEqual([...frozen], snapshot)
})

test('bad input and bad opts never throw', () => {
  const valid = entry('2026-01-01T00:00:00Z', 'allow', 'tool')
  assert.doesNotThrow(() => filterAudit(null))
  assert.doesNotThrow(() => filterAudit(undefined))
  assert.deepEqual(filterAudit('nope'), [])
  assert.deepEqual(filterAudit(42), [])
  assert.deepEqual(filterAudit([], null), [])
  assert.deepEqual(filterAudit([], 'bad'), [])
  assert.doesNotThrow(() => filterAudit([null, {}, { at: 5, decision: 7, tool: null }, valid], { decision: 'allow', tool: 'TOOL' }))
  const many = Array.from({ length: 150 }, (_, i) => entry(`2026-01-01T00:${String(i).padStart(2, '0')}:00Z`, 'allow', 'a'))
  assert.equal(filterAudit(many, { limit: NaN }).length, 100)
  assert.equal(filterAudit(many, { limit: Infinity }).length, 100)
  assert.equal(filterAudit(many, { limit: '10' }).length, 100)
})
