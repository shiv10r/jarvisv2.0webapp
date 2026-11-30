import test from "node:test";
import assert from "node:assert/strict";
import { groupBy } from "./groupBy.ts";

test("empty input returns an empty map", () => {
  const result = groupBy([], (value: string) => value);
  assert.equal(result.size, 0);
});

test("items are grouped by key in original order", () => {
  const result = groupBy(["a", "b", "aa"], (value: string) => value[0]);
  assert.deepEqual([...result.keys()], ["a", "b"]);
  assert.deepEqual(result.get("a"), ["a", "aa"]);
  assert.deepEqual(result.get("b"), ["b"]);
});

test("numeric keys work", () => {
  const result = groupBy([1, 2, 3, 4], (value: number) => value % 2);
  assert.deepEqual(result.get(0), [2, 4]);
  assert.deepEqual(result.get(1), [1, 3]);
});

test("the key function receives the index", () => {
  const result = groupBy(["a", "b", "c"], (_value: string, index: number) => index % 2);
  assert.deepEqual(result.get(0), ["a", "c"]);
  assert.deepEqual(result.get(1), ["b"]);
});

test("objects keep their identity in groups", () => {
  const first = { id: 1 };
  const second = { id: 2 };
  const result = groupBy([first, second], (item: { id: number }) => item.id);
  assert.equal(result.get(1)?.[0], first);
  assert.equal(result.get(2)?.[0], second);
});

test("a __proto__ key does not pollute the map", () => {
  const result = groupBy(["x"], () => "__proto__");
  assert.equal(result.size, 1);
  assert.deepEqual(result.get("__proto__"), ["x"]);
});
