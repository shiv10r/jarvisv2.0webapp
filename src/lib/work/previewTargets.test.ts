import { test } from 'node:test'
import assert from 'node:assert/strict'
import { previewTargets, previewUrl } from './previewTargets.ts'

const w = (summary: string, phase = 'done', tool = 'fs.write') => ({ tool, phase, summary })

test('finished page writes become preview targets, index.html first', () => {
  const tools = [w('wrote 120 bytes to dash1/app.js'), w('wrote 80 bytes to dash1/about.html'), w('wrote 60 bytes to dash1/index.html')]
  assert.deepEqual(previewTargets(tools), ['dash1/index.html', 'dash1/about.html'])
})

test('failed, running or other tools never count', () => {
  assert.deepEqual(previewTargets([w('wrote 1 bytes to a/index.html', 'failed'), w('wrote 1 bytes to a/index.html', 'running'), w('wrote 1 bytes to a/index.html', 'done', 'fs.read')]), [])
})

test('duplicates are removed and unsafe paths are dropped', () => {
  const tools = [w('wrote 1 bytes to x/index.html'), w('wrote 2 bytes to x/index.html'), w('wrote 1 bytes to ../evil/index.html'), w('wrote 1 bytes to /abs/index.html'), w('wrote 1 bytes to a//b.html')]
  assert.deepEqual(previewTargets(tools), ['x/index.html'])
})

test('no summary and an empty list give nothing; at most five are offered', () => {
  assert.deepEqual(previewTargets([]), [])
  assert.deepEqual(previewTargets([{ tool: 'fs.write', phase: 'done' }]), [])
  const many = Array.from({ length: 9 }, (_, i) => w(`wrote 1 bytes to p${i}/index.html`))
  assert.equal(previewTargets(many).length, 5)
})

test('the preview address encodes each segment and trims a trailing slash on the base', () => {
  assert.equal(previewUrl('http://localhost:5081/', 'my app/index.html'), 'http://localhost:5081/preview/my%20app/index.html')
})
