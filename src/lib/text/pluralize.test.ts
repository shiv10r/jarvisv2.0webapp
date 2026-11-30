import test from "node:test";
import assert from "node:assert/strict";
import { pluralize } from "./pluralize.ts";

test("singular count uses the singular word", () => {
  assert.equal(pluralize(1, "file"), "1 file");
});

test("plural count uses the default plural", () => {
  assert.equal(pluralize(2, "file"), "2 files");
  assert.equal(pluralize(0, "file"), "0 files");
});

test("explicit plural word is used", () => {
  assert.equal(pluralize(2, "child", "children"), "2 children");
  assert.equal(pluralize(1, "child", "children"), "1 child");
});

test("negative counts use the plural", () => {
  assert.equal(pluralize(-1, "file"), "-1 files");
});

test("empty plural suffix is allowed", () => {
  assert.equal(pluralize(3, "fish", ""), "3 ");
});
