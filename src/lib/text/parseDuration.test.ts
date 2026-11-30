import test from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "./parseDuration.ts";

test("seconds and minutes parse to milliseconds", () => {
  assert.equal(parseDuration("90s"), 90_000);
  assert.equal(parseDuration("5m"), 300_000);
});

test("hours and days parse to milliseconds", () => {
  assert.equal(parseDuration("1h"), 3_600_000);
  assert.equal(parseDuration("2d"), 172_800_000);
});

test("combined units are added", () => {
  assert.equal(parseDuration("1h30m"), 5_400_000);
  assert.equal(parseDuration("1h2m3s"), 3_723_000);
  assert.equal(parseDuration("1m1h"), 3_660_000);
});

test("zero is valid", () => {
  assert.equal(parseDuration("0s"), 0);
});

test("empty and malformed values return null", () => {
  assert.equal(parseDuration(""), null);
  assert.equal(parseDuration("1x"), null);
  assert.equal(parseDuration("1h30"), null);
  assert.equal(parseDuration(" 5m"), null);
  assert.equal(parseDuration("5m "), null);
});
