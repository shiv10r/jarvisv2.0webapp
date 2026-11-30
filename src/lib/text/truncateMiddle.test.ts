import test from "node:test";
import assert from "node:assert/strict";
import { truncateMiddle } from "./truncateMiddle.ts";

test("short text is unchanged", () => {
  assert.equal(truncateMiddle("hello", 5), "hello");
});

test("text under the limit is unchanged", () => {
  assert.equal(truncateMiddle("hi", 8), "hi");
});

test("odd max keeps the exact length", () => {
  const result = truncateMiddle("abcdefgh", 5);
  assert.equal(result, "ab…gh");
  assert.equal(result.length, 5);
});

test("even max keeps the exact length", () => {
  const result = truncateMiddle("abcdefgh", 4);
  assert.equal(result, "ab…h");
  assert.equal(result.length, 4);
});

test("three-character max keeps one character on each side", () => {
  assert.equal(truncateMiddle("abcdef", 3), "a…f");
});

test("small max returns the prefix", () => {
  assert.equal(truncateMiddle("abcdef", 2), "ab");
  assert.equal(truncateMiddle("abcdef", 1), "a");
  assert.equal(truncateMiddle("abcdef", 0), "");
  assert.equal(truncateMiddle("abcdef", -2), "");
});
