import test from "node:test";
import assert from "node:assert/strict";
import { relativeTime } from "./relativeTime.ts";

test("under 45 seconds is just now", () => {
  assert.equal(relativeTime(1000, 45_000), "just now");
  assert.equal(relativeTime(45_001, 90_000), "just now");
});

test("same time is just now", () => {
  assert.equal(relativeTime(100_000, 100_000), "just now");
});

test("45 seconds becomes one minute", () => {
  assert.equal(relativeTime(0, 45_000), "1 min ago");
  assert.equal(relativeTime(0, 90_000), "1 min ago");
});

test("minutes are counted", () => {
  assert.equal(relativeTime(0, 120_000), "2 min ago");
  assert.equal(relativeTime(0, 3_540_000), "59 min ago");
});

test("hours start at 60 minutes", () => {
  assert.equal(relativeTime(0, 3_600_000), "1 h ago");
  assert.equal(relativeTime(0, 7_200_000), "2 h ago");
});

test("days start at 24 hours", () => {
  assert.equal(relativeTime(0, 86_400_000), "1 d ago");
  assert.equal(relativeTime(0, 86_400_000 * 3), "3 d ago");
});

test("future times are reported as future", () => {
  assert.equal(relativeTime(50_000, 10_000), "in the future");
});

test("90 days ago uses days, not weeks or months", () => {
  assert.equal(relativeTime(90_000_000 - 90 * 86_400_000, 90_000_000), "90 d ago");
});
