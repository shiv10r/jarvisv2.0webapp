import test from "node:test";
import assert from "node:assert/strict";
import { ellipsizePath } from "./ellipsizePath.ts";

test("short paths are unchanged", () => {
  assert.equal(ellipsizePath("a/b.txt", 20), "a/b.txt");
});

test("long paths keep the final segment", () => {
  const result = ellipsizePath("/very/long/folder/structure/file.txt", 15);
  assert.equal(result.length, 15);
  assert.ok(result.endsWith("file.txt"));
  assert.ok(result.includes("…"));
});

test("result is exactly max characters", () => {
  assert.equal(ellipsizePath("/a/b/c/d/e/f/g.txt", 10).length, 10);
});

test("a small max returns the first characters", () => {
  assert.equal(ellipsizePath("abcdef", 2), "ab");
  assert.equal(ellipsizePath("abcdef", 0), "");
});

test("empty path returns empty", () => {
  assert.equal(ellipsizePath("", 10), "");
});
