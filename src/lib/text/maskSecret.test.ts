import test from "node:test";
import assert from "node:assert/strict";
import { maskSecret } from "./maskSecret.ts";

test("empty value stays empty", () => {
  assert.equal(maskSecret(""), "");
});

test("four characters or fewer are fully masked", () => {
  assert.equal(maskSecret("a"), "•");
  assert.equal(maskSecret("abcd"), "••••");
});

test("longer values keep the last four characters", () => {
  assert.equal(maskSecret("abcde"), "•bcde");
  assert.equal(maskSecret("123456789"), "•••••6789");
});

test("mask length matches the input length", () => {
  const result = maskSecret("secret-value");
  assert.equal(result.length, "secret-value".length);
  assert.equal(result, "••••••••alue");
});

test("unicode characters are masked by code unit", () => {
  assert.equal(maskSecret("ééééé"), "•éééé");
});
