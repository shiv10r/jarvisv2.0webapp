import test from 'node:test';
import assert from 'node:assert/strict';
import { formatBytes, formatDuration } from './format.ts';

test('0 bytes', () => {
  assert.equal(formatBytes(0), '0 B');
});

test('1536 bytes', () => {
  assert.equal(formatBytes(1536), '1.5 KB');
});

test('2048 bytes drops .0', () => {
  assert.equal(formatBytes(2048), '2 KB');
});

test('negative bytes', () => {
  assert.equal(formatBytes(-5), '0 B');
});

test('one kilobyte', () => {
  assert.equal(formatBytes(1024), '1 KB');
});

test('one megabyte', () => {
  assert.equal(formatBytes(1048576), '1 MB');
});

test('one gigabyte', () => {
  assert.equal(formatBytes(1073741824), '1 GB');
});

test('NaN bytes', () => {
  assert.equal(formatBytes(NaN), '0 B');
});

test('999 milliseconds', () => {
  assert.equal(formatDuration(999), '999 ms');
});

test('6120 milliseconds', () => {
  assert.equal(formatDuration(6120), '6.1 s');
});

test('125000 milliseconds', () => {
  assert.equal(formatDuration(125000), '2m 5s');
});

test('NaN milliseconds', () => {
  assert.equal(formatDuration(NaN), '0 ms');
});

test('1000 milliseconds', () => {
  assert.equal(formatDuration(1000), '1 s');
});

test('60000 milliseconds', () => {
  assert.equal(formatDuration(60000), '1m 0s');
});
