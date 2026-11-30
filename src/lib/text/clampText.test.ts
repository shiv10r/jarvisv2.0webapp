import test from "node:test";
import assert from "node:assert/strict";
import { clampText } from "./clampText.ts";

test("leaves text inside the range unchanged", () => {
  assert.equal(clampText("abc", 1, 5), "abc");
});

test("pads text shorter than the minimum", () => {
  assert.equal(clampText("ab", 4, 10), "ab  ");
});

test("slices text longer than the maximum", () => {
  assert.equal(clampText("abcdef", 0, 3), "abc");
});

test("negative minimum counts as zero", () => {
  assert.equal(clampText("a", -5, 5), "a");
});

test("maximum below minimum uses the minimum as the limit", () => {
  assert.equal(clampText("a", 3, 1), "a  ");
  assert.equal(clampText("abcdef", 3, 1), "abc");
});
