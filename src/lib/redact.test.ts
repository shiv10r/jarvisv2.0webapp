import { test } from 'node:test'
import assert from 'node:assert/strict'
import { redactPII } from './redact.ts'

const cases: Array<[string, string, string]> = [
  ['email', 'Mail me at a.b+c@example.co.in', 'Mail me at [email]'],
  ['phone with +91 and groups', 'Call +91 98765 43210 now', 'Call [phone] now'],
  ['plain 10 digit phone', 'Call 9876543210', 'Call [phone]'],
  ['hyphen grouped phone', 'Call 98765-43210', 'Call [phone]'],
  ['10 digits starting with 1 is not a phone', 'Ref 1234567890', 'Ref 1234567890'],
  ['aadhaar grouped 4-4-4', 'Aadhaar 2345 6789 0123', 'Aadhaar [aadhaar]'],
  ['aadhaar with hyphens', 'ID 2345-6789-0123 ok', 'ID [aadhaar] ok'],
  ['pan', 'PAN ABCDE1234F here', 'PAN [pan] here'],
  ['lowercase pan is left alone', 'code abcde1234f here', 'code abcde1234f here'],
  ['valid card (Luhn)', 'Card 4111 1111 1111 1111 ok', 'Card [card] ok'],
  ['invalid card is left alone', 'Card 4111 1111 1111 1112 ok', 'Card 4111 1111 1111 1112 ok'],
  ['21 digit run is left alone', 'order 123456789012345678901', 'order 123456789012345678901'],
  ['mixed', 'a@b.com 9876543210', '[email] [phone]'],
  ['no personal data', 'Ran 3 tests in 12 ms', 'Ran 3 tests in 12 ms'],
  ['empty', '', ''],
]

for (const [name, input, want] of cases) {
  test(name, () => assert.equal(redactPII(input).text, want))
}

test('counts only what was found', () => {
  assert.deepEqual(redactPII('a@b.com and c@d.com').counts, { email: 2 })
  assert.deepEqual(redactPII('a@b.com 9876543210 ABCDE1234F').counts, { email: 1, phone: 1, pan: 1 })
  assert.deepEqual(redactPII('nothing here').counts, {})
})
