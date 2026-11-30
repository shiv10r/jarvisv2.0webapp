import { test } from 'node:test'
import assert from 'node:assert/strict'
import { approvalSentence, previewLines, stepTitle } from './stepTitles.ts'

test('known tools get plain titles; outside tools are labelled; unknown tools get a calm default', () => {
  assert.equal(stepTitle('fs.list'), 'Listing the files')
  assert.equal(stepTitle('docs.search'), 'Searching the documents')
  assert.match(stepTitle('mcp.notes.search'), /outside tool \(notes\)/)
  assert.equal(stepTitle('weird.tool'), 'Working on it')
})

test('a write previews as the file path and added lines', () => {
  const lines = previewLines('fs.write', JSON.stringify({ path: 'notes.txt', content: 'one\ntwo' }))
  assert.deepEqual(lines, [{ kind: 'path', text: 'notes.txt' }, { kind: 'add', text: 'one' }, { kind: 'add', text: 'two' }])
})

test('other tools preview their arguments as readable JSON; broken JSON is shown as is; nothing throws', () => {
  assert.equal(previewLines('mcp.x.y', '{"a":1}').map((l) => l.text).join('\n'), '{\n  "a": 1\n}')
  assert.deepEqual(previewLines('fs.write', 'not json'), [{ kind: 'plain', text: 'not json' }])
  assert.deepEqual(previewLines('fs.write', undefined), [])
  assert.doesNotThrow(() => previewLines('fs.write', '{"path":5,"content":{}}'))
})

test('a long preview is clipped to 40 lines plus a note', () => {
  const lines = previewLines('fs.write', JSON.stringify({ path: 'a', content: Array.from({ length: 100 }, (_, i) => `l${i}`).join('\n') }))
  assert.equal(lines.length, 41)
  assert.match(lines[40].text, /more lines/)
})

test('the approval sentence is first person and names the file for a write', () => {
  assert.equal(approvalSentence('fs.write', '{"path":"notes.txt","content":"x"}'), 'I would like to write the file notes.txt.')
  assert.match(approvalSentence('fs.write', 'bad'), /write a file/)
  assert.match(approvalSentence('mcp.a.b', '{}'), /outside server/)
  assert.match(approvalSentence(undefined, undefined), /changes something/)
})
