import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitSentences } from './sentences.ts'

const cases: Array<[string, string, string[]]> = [
  ['two sentences', 'Hello. World.', ['Hello.', 'World.']],
  ['mixed terminators', 'One! Two? Three.', ['One!', 'Two?', 'Three.']],
  ['abbreviation Dr.', 'Dr. Rao fixed it. Tests pass.', ['Dr. Rao fixed it.', 'Tests pass.']],
  ['abbreviation e.g.', 'Use e.g. this one. And that.', ['Use e.g. this one.', 'And that.']],
  ['decimal number', 'Version 3.5 is out. Update now.', ['Version 3.5 is out.', 'Update now.']],
  ['file name', 'Open src/app/App.tsx now. Then run it.', ['Open src/app/App.tsx now.', 'Then run it.']],
  ['no terminator', 'No terminator here', ['No terminator here']],
  ['empty string', '', []],
  ['only spaces', '   \n ', []],
  ['ellipsis', 'Wait... What happened? OK.', ['Wait...', 'What happened?', 'OK.']],
  ['closing quote', 'He said "Done." Then left.', ['He said "Done."', 'Then left.']],
  ['hindi danda', 'हो गया। दो टेस्ट पास हुए।', ['हो गया।', 'दो टेस्ट पास हुए।']],
  ['blank lines', 'First.\n\nSecond.', ['First.', 'Second.']],
  ['trailing text', 'Done. And then', ['Done.', 'And then']],
]

for (const [name, input, want] of cases) {
  test(name, () => assert.deepEqual(splitSentences(input), want))
}
