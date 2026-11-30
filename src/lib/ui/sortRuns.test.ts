import test from "node:test";
import assert from "node:assert/strict";
import { sortRuns } from "./sortRuns.ts";

test("returns a new array sorted newest first", () => {
  const runs = [
    { id: "a", startedAt: "2024-01-01T00:00:00Z", title: "A" },
    { id: "b", startedAt: "2024-03-01T00:00:00Z", title: "B" },
    { id: "c", startedAt: "2024-02-01T00:00:00Z", title: "C" },
  ];
  const result = sortRuns(runs);
  assert.notEqual(result, runs);
  assert.deepEqual(
    result.map((run) => run.id),
    ["b", "c", "a"],
  );
});

test("invalid dates go last in original order", () => {
  const runs = [
    { id: "a", startedAt: "not-a-date", title: "A" },
    { id: "b", startedAt: "2024-01-01T00:00:00Z", title: "B" },
    { id: "c", startedAt: "", title: "C" },
    { id: "d", startedAt: "2024-02-01T00:00:00Z", title: "D" },
  ];
  assert.deepEqual(
    sortRuns(runs).map((run) => run.id),
    ["d", "b", "a", "c"],
  );
});

test("equal times keep original order", () => {
  const runs = [
    { id: "a", startedAt: "2024-01-01T00:00:00Z", title: "A" },
    { id: "b", startedAt: "2024-01-01T00:00:00Z", title: "B" },
    { id: "c", startedAt: "2024-02-01T00:00:00Z", title: "C" },
    { id: "d", startedAt: "2024-01-01T00:00:00Z", title: "D" },
  ];
  assert.deepEqual(
    sortRuns(runs).map((run) => run.id),
    ["c", "a", "b", "d"],
  );
});

test("empty input returns an empty array", () => {
  assert.deepEqual(sortRuns([]), []);
});

test("does not mutate the input array", () => {
  const runs = [
    { id: "a", startedAt: "2024-01-01T00:00:00Z", title: "A" },
    { id: "b", startedAt: "2024-03-01T00:00:00Z", title: "B" },
    { id: "c", startedAt: "not-a-date", title: "C" },
  ];
  const before = runs.map((run) => run.id);
  sortRuns(runs);
  assert.deepEqual(
    runs.map((run) => run.id),
    before,
  );
});
