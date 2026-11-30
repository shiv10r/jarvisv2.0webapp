import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupRunsByDay } from './groupRunsByDay.ts'

const run = (id: string, startedAt: string) => ({ id, startedAt, title: `Run ${id}` })

test('today and yesterday use UTC calendar days', () => {
  const now = new Date('2026-11-30T23:30:00Z')
  const groups = groupRunsByDay([
    run('yesterday', '2026-11-29T23:30:00Z'),
    run('today', '2026-11-30T00:05:00Z')
  ], now)
  assert.deepEqual(groups.map((group) => ({ label: group.label, ids: group.runs.map((item) => item.id) })), [
    { label: 'Today', ids: ['today'] },
    { label: 'Yesterday', ids: ['yesterday'] }
  ])
})

test('older UTC dates use English weekday and month names without padding', () => {
  const groups = groupRunsByDay([
    run('nov', '2026-11-24T09:00:00Z'),
    run('jan', '2026-01-02T09:00:00Z')
  ], new Date('2026-11-30T12:00:00Z'))
  assert.deepEqual(groups.map((group) => group.label), ['Tue 24 Nov', 'Fri 2 Jan'])
})

test('groups and runs are newest first', () => {
  const groups = groupRunsByDay([
    run('old-late', '2026-11-20T23:00:00Z'),
    run('recent-early', '2026-11-29T01:00:00Z'),
    run('recent-late', '2026-11-29T22:00:00Z'),
    run('old-early', '2026-11-20T08:00:00Z'),
    run('today', '2026-11-30T01:00:00Z')
  ], new Date('2026-11-30T12:00:00Z'))
  assert.deepEqual(groups.map((group) => ({ label: group.label, ids: group.runs.map((item) => item.id) })), [
    { label: 'Today', ids: ['today'] },
    { label: 'Yesterday', ids: ['recent-late', 'recent-early'] },
    { label: 'Fri 20 Nov', ids: ['old-late', 'old-early'] }
  ])
})

test('invalid startedAt values go into a final Earlier group in input order', () => {
  const groups = groupRunsByDay([
    run('today', '2026-11-30T10:00:00Z'),
    run('bad-one', 'not a date'),
    run('older', '2026-11-24T10:00:00Z'),
    run('bad-two', ''),
    run('bad-three', '   ')
  ], new Date('2026-11-30T12:00:00Z'))
  assert.deepEqual(groups.map((group) => ({ label: group.label, ids: group.runs.map((item) => item.id) })), [
    { label: 'Today', ids: ['today'] },
    { label: 'Tue 24 Nov', ids: ['older'] },
    { label: 'Earlier', ids: ['bad-one', 'bad-two', 'bad-three'] }
  ])
})

test('empty input returns no groups', () => {
  assert.deepEqual(groupRunsByDay([], new Date('2026-11-30T12:00:00Z')), [])
})

test('the input array and its run objects are not modified', () => {
  const first = run('first', '2026-11-29T10:00:00Z')
  const second = run('second', '2026-11-30T10:00:00Z')
  const third = run('third', '2026-11-29T20:00:00Z')
  const runs = [first, second, third]
  const snapshot = runs.map((item) => ({ ...item }))
  const groups = groupRunsByDay(runs, new Date('2026-11-30T12:00:00Z'))
  assert.deepEqual(runs, snapshot)
  assert.equal(groups[0].runs[0], second)
  assert.equal(groups[1].runs[0], third)
  assert.equal(groups[1].runs[1], first)
})

test('non-array runs return an empty list without throwing', () => {
  const now = new Date('2026-11-30T12:00:00Z')
  for (const value of [null, undefined, 42, 'runs', {}]) {
    const badRuns = value as unknown as Parameters<typeof groupRunsByDay>[0]
    assert.doesNotThrow(() => groupRunsByDay(badRuns, now))
    assert.deepEqual(groupRunsByDay(badRuns, now), [])
  }
})

test('a bad now falls back safely without throwing', () => {
  const runs = [run('one', '2026-11-30T10:00:00Z')]
  for (const value of [new Date(NaN), null, undefined, '2026-11-30', 42, {}]) {
    const badNow = value as unknown as Date
    assert.doesNotThrow(() => groupRunsByDay(runs, badNow))
    assert.equal(groupRunsByDay(runs, badNow).length, 1)
  }
})

test('calendar day boundaries follow UTC rather than the local timezone', () => {
  const groups = groupRunsByDay([
    run('today', '2026-11-30T00:00:00Z'),
    run('future', '2026-12-01T00:00:00Z'),
    run('yesterday', '2026-11-29T23:59:00Z')
  ], new Date('2026-11-30T23:59:00Z'))
  assert.deepEqual(groups.map((group) => ({ label: group.label, ids: group.runs.map((item) => item.id) })), [
    { label: 'Tue 1 Dec', ids: ['future'] },
    { label: 'Today', ids: ['today'] },
    { label: 'Yesterday', ids: ['yesterday'] }
  ])
})

test('runs with the same startedAt keep their input order', () => {
  const groups = groupRunsByDay([
    run('a', '2026-11-29T10:00:00Z'),
    run('b', '2026-11-29T10:00:00Z'),
    run('c', '2026-11-29T10:00:00Z')
  ], new Date('2026-11-30T12:00:00Z'))
  assert.deepEqual(groups[0].runs.map((item) => item.id), ['a', 'b', 'c'])
})
