import test from 'node:test';
import assert from 'node:assert/strict';
import { stripAnsi } from './stripAnsi.ts';

test('removes SGR colour sequences', () => {
  assert.equal(stripAnsi('\u001b[31mred\u001b[0m'), 'red');
});

test('returns plain text unchanged', () => {
  assert.equal(stripAnsi('plain'), 'plain');
});

test('removes CSI erase-line sequences', () => {
  assert.equal(stripAnsi('a\u001b[2Kb'), 'ab');
});

test('returns empty string unchanged', () => {
  assert.equal(stripAnsi(''), '');
});

test('preserves tabs and newlines', () => {
  assert.equal(stripAnsi('tab\tline\n'), 'tab\tline\n');
});
