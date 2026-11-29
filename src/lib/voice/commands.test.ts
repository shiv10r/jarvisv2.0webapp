import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseVoiceCommand } from './commands.ts'

const accepted: Array<[string, string]> = [
  ['stop', 'stop'], ['Jarvis, stop!', 'stop'], ['stop it', 'stop'], ['ruko', 'stop'], ['ruk jao', 'stop'], ['band karo', 'stop'],
  ['confirm', 'confirm'], ['CONFIRM', 'confirm'], ['Please, confirm.', 'confirm'], ['OK Jarvis please confirm', 'confirm'],
  ['haan confirm', 'confirm'], ['confirm kar do', 'confirm'], ['confirmed', 'confirm'],
  ['cancel', 'cancel'], ['cancel it', 'cancel'], ['nahi', 'cancel'], ['mat karo', 'cancel'], ['nahi cancel', 'cancel'],
  ['undo', 'undo'], ['undo that', 'undo'], ['Jarvis, undo it', 'undo'], ['wapas karo', 'undo'],
]

const rejected: string[] = [
  '', '   ', 'jarvis', 'please',
  'yes', 'haan', 'ok', 'go ahead',
  "don't stop", 'do not confirm', 'I will confirm later', 'confirm the install', 'confirm confirm',
  'stop the server', 'stopped', 'cancel my subscription', 'undo the last three commits',
  'Jarvis confirm and delete everything',
  'constructor', '__proto__', 'toString', 'hasOwnProperty',
]

for (const [input, want] of accepted) {
  test(`accepts "${input}" as ${want}`, () => assert.equal(parseVoiceCommand(input), want))
}
for (const input of rejected) {
  test(`rejects "${input}"`, () => assert.equal(parseVoiceCommand(input), null))
}
