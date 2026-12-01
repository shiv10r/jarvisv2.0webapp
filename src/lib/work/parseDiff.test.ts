import test from 'node:test'
import assert from 'node:assert/strict'
import { parseDiff } from './parseDiff.ts'

test('one file with two hunks is parsed into two hunks', () => {
  const diff = [
    'diff --git a/src/app.ts b/src/app.ts',
    'index 1111111..2222222 100644',
    '--- a/src/app.ts',
    '+++ b/src/app.ts',
    '@@ -1,3 +1,3 @@',
    ' const a = 1',
    '-const b = 2',
    '+const b = 3',
    ' const c = 3',
    '@@ -10,2 +10,2 @@',
    '-old',
    '+new',
  ].join('\n')
  const files = parseDiff(diff)
  assert.equal(files.length, 1)
  assert.equal(files[0].file, 'src/app.ts')
  assert.equal(files[0].hunks.length, 2)
  assert.equal(files[0].hunks[1].header, '@@ -10,2 +10,2 @@')
})

test('added and removed line counts are correct', () => {
  const diff = [
    'diff --git a/a.txt b/a.txt',
    '--- a/a.txt',
    '+++ b/a.txt',
    '@@ -1,2 +1,2 @@',
    '-one',
    '+ONE',
    '-two',
    '+TWO',
    ' same',
  ].join('\n')
  const lines = parseDiff(diff)[0].hunks[0].lines
  assert.equal(lines.filter((line) => line.kind === 'add').length, 2)
  assert.equal(lines.filter((line) => line.kind === 'del').length, 2)
  assert.equal(lines.filter((line) => line.kind === 'ctx').length, 1)
})

test('an empty diff returns an empty list', () => {
  assert.deepEqual(parseDiff(''), [])
})

test('header lines are skipped and markup stays plain text', () => {
  const diff = [
    'diff --git a/x.html b/x.html',
    '--- a/x.html',
    '+++ b/x.html',
    '@@ -1 +1 @@',
    '-<i>old</i>',
    '+<b>x</b>',
  ].join('\n')
  const lines = parseDiff(diff)[0].hunks[0].lines
  assert.deepEqual(lines, [
    { kind: 'del', text: '<i>old</i>' },
    { kind: 'add', text: '<b>x</b>' },
  ])
})
