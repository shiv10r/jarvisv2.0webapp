import test from "node:test";
import assert from "node:assert/strict";
import { clamp, percent } from "./clamp.ts";

test("clamp leaves an in-range number unchanged", () => {
  assert.equal(clamp(5, 0, 10), 5);
});

test("clamp applies the lower and upper bounds", () => {
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(11, 0, 10), 10);
});

test("clamp works with non-zero bounds", () => {
  assert.equal(clamp(2, 5, 9), 5);
  assert.equal(clamp(12, 5, 9), 9);
});

test("percent returns a whole number", () => {
  assert.equal(percent(1, 4), 25);
  assert.equal(percent(2, 3), 67);
});

test("percent handles zero, overflow and negative values", () => {
  assert.equal(percent(1, 0), 0);
  assert.equal(percent(5, 4), 100);
  assert.equal(percent(-1, 4), 0);
});
