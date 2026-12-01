import test from "node:test";
import assert from "node:assert/strict";
import { formatClock } from "./formatClock.ts";

test("zero seconds", () => {
  assert.equal(formatClock(0), "0:00");
});

test("under a minute", () => {
  assert.equal(formatClock(59), "0:59");
});

test("exactly one minute", () => {
  assert.equal(formatClock(60), "1:00");
});

test("minutes and seconds", () => {
  assert.equal(formatClock(65), "1:05");
});

test("just under one hour", () => {
  assert.equal(formatClock(3599), "59:59");
});

test("exactly one hour", () => {
  assert.equal(formatClock(3600), "1:00:00");
});

test("hours with zero-padded minutes and seconds", () => {
  assert.equal(formatClock(3725), "1:02:05");
});

test("negative values", () => {
  assert.equal(formatClock(-5), "0:00");
});

test("NaN", () => {
  assert.equal(formatClock(Number.NaN), "0:00");
});

test("Infinity", () => {
  assert.equal(formatClock(Number.POSITIVE_INFINITY), "0:00");
  assert.equal(formatClock(Number.NEGATIVE_INFINITY), "0:00");
});

test("fractions are floored", () => {
  assert.equal(formatClock(1.9), "0:01");
  assert.equal(formatClock(65.99), "1:05");
});
