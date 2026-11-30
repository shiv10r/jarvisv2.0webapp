import test from "node:test";
import assert from "node:assert/strict";
import { chunkArray } from "./chunkArray.ts";

test("array is split into chunks of the requested size", () => {
  assert.deepEqual(chunkArray([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});

test("empty input returns an empty array", () => {
  assert.deepEqual(chunkArray([], 3), []);
});

test("one chunk when size exceeds the length", () => {
  assert.deepEqual(chunkArray(["a", "b"], 5), [["a", "b"]]);
});

test("size of one keeps each item in its own chunk", () => {
  assert.deepEqual(chunkArray(["a", "b"], 1), [["a"], ["b"]]);
});

test("sizes below one throw RangeError", () => {
  assert.throws(() => chunkArray([1], 0), RangeError);
  assert.throws(() => chunkArray([1], -1), RangeError);
});

test("input array is not mutated", () => {
  const input = [1, 2, 3];
  const result = chunkArray(input, 2);
  assert.deepEqual(input, [1, 2, 3]);
  assert.notEqual(result[0], input);
});
