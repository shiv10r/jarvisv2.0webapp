import test from "node:test";
import assert from "node:assert/strict";
import { isoDateOnly } from "./isoDateOnly.ts";

test("keeps the date part of a timestamp", () => {
  assert.equal(isoDateOnly("2026-03-01T12:34:56Z"), "2026-03-01");
});

test("returns a date-only string unchanged", () => {
  assert.equal(isoDateOnly("2026-03-01"), "2026-03-01");
});

test("missing and empty values return empty", () => {
  assert.equal(isoDateOnly(null), "");
  assert.equal(isoDateOnly(undefined), "");
  assert.equal(isoDateOnly(""), "");
});

test("garbage returns empty", () => {
  assert.equal(isoDateOnly("not a date"), "");
  assert.equal(isoDateOnly("01-03-2026"), "");
});

test("non-string input returns empty", () => {
  assert.equal(isoDateOnly(123 as unknown as string), "");
});
