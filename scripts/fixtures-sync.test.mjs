// Acceptance tests for scripts/fixtures-sync.mjs (written by Claude; builders must not edit).
// CLI: node scripts/fixtures-sync.mjs --from <apiFixturesDir> --to <outDir>   (to defaults to src/mocks/fixtures)
// Manifest: <from>/scenarios.sha256, one line per file, `sha256sum` format: "<64 hex>  <path relative to from, forward slashes>".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const script = join(process.cwd(), 'scripts', 'fixtures-sync.mjs')
const sha = (s) => createHash('sha256').update(s).digest('hex')

function makeSource(files) {
  const base = join(process.cwd(), '.tmp-fixtures-test')
  mkdirSync(base, { recursive: true })
  const root = mkdtempSync(join(base, 'case-'))
  const from = join(root, 'from')
  const to = join(root, 'to')
  const lines = []
  for (const [rel, body] of Object.entries(files)) {
    const f = join(from, rel)
    mkdirSync(join(f, '..'), { recursive: true })
    writeFileSync(f, body)
    if (/^(scenarios|audio|tts)\//.test(rel)) lines.push(`${sha(body)}  ${rel}`)
  }
  writeFileSync(join(from, 'scenarios.sha256'), lines.join('\n') + '\n')
  return { root, from, to }
}
const run = (from, to) => spawnSync(process.execPath, [script, '--from', from, '--to', to], { encoding: 'utf8' })

test('matching manifest: copies scenarios, audio and tts, exit 0', () => {
  const c = makeSource({ 'scenarios/a.json': '{"a":1}', 'scenarios/parts/p.json': '{"p":1}', 'audio/x.webm': 'AUDIO', 'tts/y.mp3': 'TTS' })
  const r = run(c.from, c.to)
  assert.equal(r.status, 0, r.stderr)
  assert.equal(readFileSync(join(c.to, 'scenarios/a.json'), 'utf8'), '{"a":1}')
  assert.equal(readFileSync(join(c.to, 'scenarios/parts/p.json'), 'utf8'), '{"p":1}')
  assert.equal(readFileSync(join(c.to, 'audio/x.webm'), 'utf8'), 'AUDIO')
  assert.equal(readFileSync(join(c.to, 'tts/y.mp3'), 'utf8'), 'TTS')
  rmSync(c.root, { recursive: true, force: true })
})

test('tampered file: exit 1, nothing copied', () => {
  const c = makeSource({ 'scenarios/a.json': '{"a":1}', 'tts/y.mp3': 'TTS' })
  writeFileSync(join(c.from, 'scenarios/a.json'), '{"a":2}') // changed after the manifest was written
  const r = run(c.from, c.to)
  assert.equal(r.status, 1)
  assert.match(r.stderr + r.stdout, /a\.json/)
  assert.equal(existsSync(join(c.to, 'scenarios')), false)
  assert.equal(existsSync(join(c.to, 'tts')), false)
  rmSync(c.root, { recursive: true, force: true })
})

test('missing source dir: exit 1 with a clear message', () => {
  const r = run(join(process.cwd(), '.tmp-fixtures-test', 'does-not-exist'), join(process.cwd(), '.tmp-fixtures-test', 'out'))
  assert.equal(r.status, 1)
  assert.match(r.stderr + r.stdout, /source|not found|missing/i)
})

test('only scenarios, audio and tts are copied (not model or runner)', () => {
  const c = makeSource({ 'scenarios/a.json': '{}', 'model/router/default.json': '{}', 'runner/x/y.json': '{}' })
  const r = run(c.from, c.to)
  assert.equal(r.status, 0, r.stderr)
  assert.equal(existsSync(join(c.to, 'scenarios/a.json')), true)
  assert.equal(existsSync(join(c.to, 'model')), false)
  assert.equal(existsSync(join(c.to, 'runner')), false)
  rmSync(c.root, { recursive: true, force: true })
})
