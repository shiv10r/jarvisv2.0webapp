import test from "node:test";
import assert from "node:assert/strict";
import { sortRuns } from "./sortRuns.ts";

const run = (id: string, startedAt: string) => ({ id, startedAt, title: id });

test("sorts newest first", () => {
  const input = [
    run("old", "2026-01-01T00:00:00Z"),
    run("new", "2026-03-01T00:00:00Z"),
    run("mid", "2026-02-01T00:00:00Z"),
  ];
  assert.deepEqual(
    sortRuns(input).map((item) => item.id),
    ["new", "mid", "old"],
  );
});

test("invalid dates go last in original order", () => {
  const input = [
    run("bad1", "not-a-date"),
    run("good", "2026-01-01T00:00:00Z"),
    run("bad2", ""),
  ];
  assert.deepEqual(
    sortRuns(input).map((item) => item.id),
    ["good", "bad1", "bad2"],
  );
});

test("equal times keep original order", () => {
  const input = [
    run("first", "2026-01-01T00:00:00Z"),
    run("second", "2026-01-01T00:00:00Z"),
  ];
  assert.deepEqual(
    sortRuns(input).map((item) => item.id),
    ["first", "second"],
  );
});

test("empty input returns empty", () => {
  assert.deepEqual(sortRuns([]), []);
});

test("input is not modified", () => {
  const input = [
    run("a", "2026-01-01T00:00:00Z"),
    run("b", "2026-02-01T00:00:00Z"),
  ];
  const copy = input.map((item) => item.id);
  sortRuns(input);
  assert.deepEqual(
    input.map((item) => item.id),
    copy,
  );
});
