import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toSpeakable } from './speakable.ts'

const cases: Array<[string, string, string]> = [
  ['small numbers become words', 'Ran 3 tests', 'Ran three tests'],
  ['twelve and twenty', 'All 12 files and 20 tests', 'All twelve files and twenty tests'],
  ['zero', 'Found 0 errors', 'Found zero errors'],
  ['versions keep digits', 'Version 3.5 is out', 'Version 3.5 is out'],
  ['big numbers keep digits', 'There are 250 files', 'There are 250 files'],
  ['21 keeps digits', 'Got 21 results', 'Got 21 results'],
  ['percent', '95% passed', '95 percent passed'],
  ['small percent', '5% failed', 'five percent failed'],
  ['path in backticks', 'Open `src/app/App.tsx` now', 'Open a file now'],
  ['windows path in backticks', 'See `C:\\work\\a.cs` please', 'See a file please'],
  ['file name in backticks', 'Edit `App.tsx` first', 'Edit a file first'],
  ['command in backticks is read', 'Run `npm test` again', 'Run npm test again'],
  ['package name in backticks is read', 'Install `idb-keyval`', 'Install idb-keyval'],
  ['bare url', 'See https://example.com/a?b=1 for details', 'See a link for details'],
  ['markdown link keeps the text', '**Done** and [docs](https://x.y)', 'Done and docs'],
  ['heading marker', '## Result', 'Result'],
  ['list markers', '- one\n- two', 'one two'],
  ['fenced code block', 'Here:\n```ts\nconst a = 1\n```\nDone.', 'Here: The code is on screen. Done.'],
  ['number inside code is converted', 'Do `step 3` next', 'Do step three next'],
  ['whitespace collapsed', '  a   b \n c  ', 'a b c'],
  ['empty', '', ''],
]

for (const [name, input, want] of cases) {
  test(name, () => assert.equal(toSpeakable(input), want))
}
