import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reasonFor } from './hubClient.ts'

// connectHub opens a real SignalR connection, so only the exported refusal helper is exercised here.
// The decision and stop calls are covered indirectly by reasonFor and the server routes they post to.

test('a refusal the person can fix comes back as plain words', () => {
  assert.equal(reasonFor(422), 'That did not match. Check it and try again.')
  assert.equal(reasonFor(429), 'Too many wrong tries. PIN approvals are locked for a while. Try again later.')
  assert.equal(reasonFor(403), 'This device is not allowed to approve that. Use your trusted desktop.')
  assert.equal(reasonFor(409), 'That approval has expired or was already used.')
})

test('an unknown failure says only that the decision could not be sent', () => {
  assert.equal(reasonFor(500), 'I could not send that decision.')
  assert.equal(reasonFor(0), 'I could not send that decision.')
})

test('the message never echoes the status number back to the person', () => {
  assert.equal(reasonFor(418).includes('418'), false)
})
