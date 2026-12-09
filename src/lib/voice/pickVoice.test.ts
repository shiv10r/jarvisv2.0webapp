import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickVoice } from './pickVoice.ts'

const v = (name: string, lang = 'en-US', localService = true) => ({ name, lang, localService })

test('a natural online voice beats the old desktop voice', () => {
  const list = [v('Microsoft David Desktop - English (United States)'), v('Microsoft Aria Online (Natural) - English (United States)', 'en-US', false)]
  assert.equal(pickVoice(list, 'en-US')?.name, 'Microsoft Aria Online (Natural) - English (United States)')
})

test('the right language wins over a more natural voice in another language', () => {
  const list = [v('Microsoft Denise Online (Natural) - French', 'fr-FR', false), v('Microsoft Zira Desktop', 'en-US')]
  assert.equal(pickVoice(list, 'en-US')?.name, 'Microsoft Zira Desktop')
})

test('a regional match is accepted when there is no exact match', () => {
  assert.equal(pickVoice([v('Google UK English Male', 'en-GB', false)], 'en-US')?.name, 'Google UK English Male')
})

test('no voice in the language gives null so the browser default is used', () => {
  assert.equal(pickVoice([v('Hans', 'de-DE')], 'en-US'), null)
  assert.equal(pickVoice([], 'en-US'), null)
})

test('equal scores keep the first voice listed', () => {
  assert.equal(pickVoice([v('Alpha'), v('Beta')], 'en-US')?.name, 'Alpha')
})
