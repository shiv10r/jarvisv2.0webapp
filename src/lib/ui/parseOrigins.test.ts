import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseOrigins } from './parseOrigins.ts'

test('plain http and https origins are kept in order', () => {
  assert.deepEqual(parseOrigins('https://a.example, http://b.example'), ['https://a.example', 'http://b.example'])
  assert.deepEqual(parseOrigins('http://one.test'), ['http://one.test'])
})

test('a trailing slash is removed', () => {
  assert.deepEqual(parseOrigins('https://a.example/,http://b.example/'), ['https://a.example', 'http://b.example'])
  assert.deepEqual(parseOrigins('https://a.example'), ['https://a.example'])
})

test('whitespace around entries and separators is trimmed', () => {
  assert.deepEqual(parseOrigins('  https://a.example  ,\t http://b.example\n'), ['https://a.example', 'http://b.example'])
  assert.deepEqual(parseOrigins(' , https://a.example , '), ['https://a.example'])
})

test('duplicate hosts ignore case and keep the first-seen entry', () => {
  assert.deepEqual(parseOrigins('https://Example.COM,http://example.com,HTTPS://EXAMPLE.com'), ['https://example.com'])
  assert.deepEqual(parseOrigins('https://a.example,https://b.example,http://A.example'), ['https://a.example', 'https://b.example'])
})

test('wildcards and empty entries are dropped', () => {
  assert.deepEqual(parseOrigins('*,https://a.example,, ,*,'), ['https://a.example'])
  assert.deepEqual(parseOrigins('*'), [])
  assert.deepEqual(parseOrigins(''), [])
  assert.deepEqual(parseOrigins('   '), [])
})

test('non http and https schemes are dropped', () => {
  assert.deepEqual(parseOrigins('ftp://a.example,javascript:alert(1),ws://b.example,data:text/plain,hi,file:///tmp'), [])
  assert.deepEqual(parseOrigins('ftp://a.example,https://ok.example,mailto:x@y.test'), ['https://ok.example'])
})

test('origins with a path, query or hash are dropped', () => {
  assert.deepEqual(parseOrigins('https://a.example/path,http://b.example/,https://c.example/?x=1,https://d.example/#f'), ['http://b.example'])
  assert.deepEqual(parseOrigins('https://a.example//'), [])
})

test('garbage and malformed urls are dropped', () => {
  assert.deepEqual(parseOrigins('not a url,://,http://,https://,hello.example'), [])
  assert.deepEqual(parseOrigins('http://[::1,https://a.example'), ['https://a.example'])
  assert.deepEqual(parseOrigins('https://exa mple.com'), [])
})

test('non-string input returns an empty array without throwing', () => {
  const bad: unknown[] = [undefined, null, 42, true, {}, [], Symbol('x'), () => 'https://a.example']
  for (const value of bad) {
    assert.doesNotThrow(() => assert.deepEqual(parseOrigins(value as string), []))
  }
})

test('ports, credentials and unusual hosts are handled without throwing', () => {
  assert.deepEqual(parseOrigins('http://localhost:3000,https://localhost:3000/'), ['http://localhost:3000'])
  assert.deepEqual(parseOrigins('http://user:pass@example.test'), [])
  assert.deepEqual(parseOrigins('https://127.0.0.1,HTTPS://127.0.0.1'), ['https://127.0.0.1'])
})
