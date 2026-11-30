import test from "node:test";
import assert from "node:assert/strict";
import { slugify } from "./slugify.ts";

test("punctuation becomes a single dash", () => {
  assert.equal(slugify("Hello, World!"), "hello-world");
  assert.equal(slugify("a__b"), "a-b");
});

test("leading and trailing separators are removed", () => {
  assert.equal(slugify("  a b  "), "a-b");
  assert.equal(slugify("---"), "");
});

test("empty input returns empty", () => {
  assert.equal(slugify(""), "");
});

test("letters and digits are kept", () => {
  assert.equal(slugify("a1 b2"), "a1-b2");
  assert.equal(slugify("Café déjà vu"), "café-déjà-vu");
});

test("unicode letters are kept", () => {
  assert.equal(slugify("हो गया"), "हो-गया");
});

test("dashes and ellipsis each become one dash", () => {
  assert.equal(slugify("A—B…C"), "a-b-c");
});
