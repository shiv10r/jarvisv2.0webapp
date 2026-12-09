import { test } from 'node:test'
import assert from 'node:assert/strict'
import { codeLines, fileLabel, firstFile, previewFor, treeRows } from './projectTree.ts'

const e = (path: string, kind: 'file' | 'dir' = 'file') => ({ path, kind })

test('rows are indented by depth and a closed folder hides what is inside it', () => {
  const entries = [e('app', 'dir'), e('app/app.js'), e('app/sub', 'dir'), e('app/sub/x.css'), e('index.html')]
  assert.deepEqual(treeRows(entries).map((r) => `${r.depth}:${r.name}`), ['0:app', '1:app.js', '1:sub', '2:x.css', '0:index.html'])
  assert.deepEqual(treeRows(entries, new Set(['app'])).map((r) => r.name), ['app', 'index.html'])
  assert.deepEqual(treeRows(entries, new Set(['app/sub'])).map((r) => r.name), ['app', 'app.js', 'sub', 'index.html'])
})

test('the preview shows the selected page, or the index.html beside the selected file, or the first page', () => {
  const entries = [e('dash', 'dir'), e('dash/app.js'), e('dash/index.html'), e('index.html'), e('README.md')]
  assert.equal(previewFor('dash/app.js', entries), 'dash/index.html')
  assert.equal(previewFor('dash/index.html', entries), 'dash/index.html')
  assert.equal(previewFor('README.md', entries), 'index.html')
  assert.equal(previewFor(null, entries), 'index.html')
  assert.equal(previewFor('a.js', [e('a.js')]), null)
  assert.equal(previewFor(null, [e('x', 'dir'), e('x/page.htm')]), 'x/page.htm')
})

test('the first file opened is the built page when there is one', () => {
  assert.equal(firstFile([e('README.md'), e('app.js'), e('index.html')]), 'index.html')
  assert.equal(firstFile([e('README.md'), e('app.js')]), 'README.md')
  assert.equal(firstFile([]), null)
})

test('file labels come from the last extension; dotfiles and no extension are just File', () => {
  assert.equal(fileLabel('a/index.html'), 'Web page')
  assert.equal(fileLabel('app.JS'), 'Script')
  assert.equal(fileLabel('a.test.js'), 'Script')
  assert.equal(fileLabel('notes.md'), 'Notes')
  assert.equal(fileLabel('.env'), 'File')
  assert.equal(fileLabel('Makefile'), 'File')
  assert.equal(fileLabel('a.xyz'), 'File')
})

test('code lines are numbered from 1, handle windows line endings, and long files are cut', () => {
  assert.deepEqual(codeLines('a\r\nb'), [{ n: 1, text: 'a' }, { n: 2, text: 'b' }])
  assert.equal(codeLines(Array.from({ length: 5000 }, () => 'x').join('\n')).length, 2000)
  assert.deepEqual(codeLines(''), [{ n: 1, text: '' }])
})
