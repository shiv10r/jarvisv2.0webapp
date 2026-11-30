import test from "node:test";
import assert from "node:assert/strict";
import { colorForStatus } from "./colorForStatus.ts";

test("maps known statuses to tones", () => {
  assert.equal(colorForStatus("succeeded"), "ok");
  assert.equal(colorForStatus("failed"), "bad");
  assert.equal(colorForStatus("denied"), "bad");
  assert.equal(colorForStatus("running"), "busy");
  assert.equal(colorForStatus("queued"), "busy");
  assert.equal(colorForStatus("cancelled"), "muted");
});

test("unknown statuses are muted", () => {
  assert.equal(colorForStatus("something"), "muted");
  assert.equal(colorForStatus(""), "muted");
});

test("inherited names are muted", () => {
  assert.equal(colorForStatus("constructor"), "muted");
  assert.equal(colorForStatus("__proto__"), "muted");
});

test("undefined is muted", () => {
  assert.equal(colorForStatus(undefined), "muted");
});
