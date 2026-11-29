// Acceptance tests for scripts/gallery-index.mjs (written by Claude; builders must not edit).
// CLI: node scripts/gallery-index.mjs --dir <folder>   reads <folder>/*.png named <screen>__<device>__<theme>.png
// and writes <folder>/index.html. Default folder: e2e/gallery.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const script = join(process.cwd(), 'scripts', 'gallery-index.mjs')

function makeDir(names) {
  const base = join(process.cwd(), '.tmp-gallery-test')
  mkdirSync(base, { recursive: true })
  const dir = mkdtempSync(join(base, 'case-'))
  for (const n of names) writeFileSync(join(dir, n), 'png')
  return dir
}
const gen = (dir) => {
  const r = spawnSync(process.execPath, [script, '--dir', dir], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return readFileSync(join(dir, 'index.html'), 'utf8')
}
const count = (s, re) => (s.match(re) || []).length

test('two screens x three devices: two tables, six images', () => {
  const names = []
  for (const screen of ['home', 'approval']) for (const device of ['iphone15', 'android360', 'laptop']) names.push(`${screen}__${device}__dark.png`)
  const dir = makeDir(names)
  const html = gen(dir)
  assert.equal(count(html, /<table/g), 2)
  assert.equal(count(html, /<img/g), 6)
  assert.match(html, /home/)
  assert.match(html, /approval/)
  rmSync(dir, { recursive: true, force: true })
})

test('file names are HTML-escaped', () => {
  const dir = makeDir(['a&b__phone__dark.png'])
  const html = gen(dir)
  assert.ok(html.includes('a&amp;b'))
  assert.ok(!/a&b__/.test(html), 'raw ampersand name must not appear')
  rmSync(dir, { recursive: true, force: true })
})

test('empty folder writes a friendly page', () => {
  const dir = makeDir([])
  const html = gen(dir)
  assert.match(html, /No screenshots yet/)
  assert.equal(count(html, /<img/g), 0)
  rmSync(dir, { recursive: true, force: true })
})

test('shows device and theme for each image, ignores other files, and is deterministic', () => {
  const dir = makeDir(['home__laptop__light.png', 'home__laptop__dark.png', 'notes.txt', 'oddname.png'])
  const a = gen(dir)
  const b = gen(dir)
  assert.equal(a, b)
  assert.match(a, /laptop/)
  assert.match(a, /light/)
  assert.match(a, /dark/)
  assert.equal(count(a, /<img/g), 2) // oddname.png does not match the pattern, notes.txt is not a png
  rmSync(dir, { recursive: true, force: true })
})
