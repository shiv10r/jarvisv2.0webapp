import { test } from 'node:test'
import assert from 'node:assert/strict'
import { auditSummary } from './auditSummary.ts'

test('the policy word require_approval reads as asked', () => {
  assert.equal(auditSummary({ tool: 'fs.delete', decision: 'require_approval', tier: 'T2' }), 'Asked about fs.delete (T2)')
})

test('allow, deny and ask name the tool and tier', () => {
  assert.equal(auditSummary({ tool: 'fs.list', decision: 'allow', tier: 'T1' }), 'Allowed fs.list (T1)')
  assert.equal(auditSummary({ tool: 'fs.write', decision: 'deny', tier: 'T2' }), 'Blocked fs.write (T2)')
  assert.equal(auditSummary({ tool: 'mcp.notes.search', decision: 'ask', tier: 'T3' }), 'Asked about mcp.notes.search (T3)')
})

test('unknown and missing decisions are recorded', () => {
  assert.equal(auditSummary({ tool: 'fs.list', decision: 'review', tier: 'T1' }), 'Recorded fs.list (T1)')
  assert.equal(auditSummary({ tool: 'fs.list', tier: 'T1' }), 'Recorded fs.list (T1)')
  assert.equal(auditSummary({ tool: 'fs.list', decision: 'ALLOW', tier: 'T1' }), 'Recorded fs.list (T1)')
})

test('a missing tool becomes an action', () => {
  assert.equal(auditSummary({ decision: 'allow', tier: 'T1' }), 'Allowed an action (T1)')
  assert.equal(auditSummary({ decision: 'deny', tier: 'T1' }), 'Blocked an action (T1)')
  assert.equal(auditSummary({ decision: 'ask', tier: 'T1' }), 'Asked about an action (T1)')
  assert.equal(auditSummary({ tool: '', decision: 'review', tier: 'T1' }), 'Recorded an action (T1)')
})

test('a missing tier leaves out the brackets', () => {
  assert.equal(auditSummary({ tool: 'fs.list', decision: 'allow' }), 'Allowed fs.list')
  assert.equal(auditSummary({ tool: 'fs.list', decision: 'deny' }), 'Blocked fs.list')
  assert.equal(auditSummary({ tool: 'fs.list', decision: 'ask' }), 'Asked about fs.list')
  assert.equal(auditSummary({ tool: 'fs.list' }), 'Recorded fs.list')
  assert.equal(auditSummary({ tool: 'fs.list', tier: '' }), 'Recorded fs.list')
  assert.equal(auditSummary({}), 'Recorded an action')
})

test('control characters, newlines and hidden formatting are removed from the tool', () => {
  assert.equal(auditSummary({ tool: 'fs.\u0007write\n\r\u001b\u007f', decision: 'allow', tier: 'T2' }), 'Allowed fs.write (T2)')
  assert.equal(auditSummary({ tool: 'a\u202Eb\u200Bc\u2028d', decision: 'deny', tier: 'T3' }), 'Blocked abcd (T3)')
})

test('tool names are cut to 40 characters after cleaning', () => {
  const longTool = 'abcdefghij'.repeat(6)
  assert.equal(auditSummary({ tool: longTool, decision: 'allow', tier: 'T1' }), `Allowed ${longTool.slice(0, 40)} (T1)`)
  assert.equal(auditSummary({ tool: `\u0000${longTool}`, decision: 'deny' }), `Blocked ${longTool.slice(0, 40)}`)
})

test('non-object input returns the recorded fallback', () => {
  const values = [null, undefined, 42, 'allow', true, Symbol('x')]
  for (const value of values) assert.equal(auditSummary(value as never), 'Recorded an action')
})

test('bad property values never throw', () => {
  const badTypes = { tool: 42, decision: {}, tier: [] }
  assert.equal(auditSummary(badTypes as never), 'Recorded an action')
  assert.doesNotThrow(() => auditSummary(Object.create(null) as never))
})

test('hostile getters and proxies never throw', () => {
  const hostile = {
    get tool(): string { throw new Error('tool') },
    get decision(): string { throw new Error('decision') },
    get tier(): string { throw new Error('tier') }
  }
  const proxy = new Proxy({}, { get() { throw new Error('nope') } })
  assert.equal(auditSummary(hostile as never), 'Recorded an action')
  assert.equal(auditSummary(proxy as never), 'Recorded an action')
  assert.doesNotThrow(() => auditSummary(proxy as never))
})
