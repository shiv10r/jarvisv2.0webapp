import test from "node:test";
import assert from "node:assert/strict";
import { parseCsvLine } from "./parseCsvLine.ts";

test("splits plain fields", () => {
  assert.deepEqual(parseCsvLine("a,b,c"), ["a", "b", "c"]);
});

test("keeps commas inside quotes", () => {
  assert.deepEqual(parseCsvLine('"a,b",c'), ["a,b", "c"]);
});

test("turns doubled quotes into one quote", () => {
  assert.deepEqual(parseCsvLine('"a""b",c'), ['a"b', "c"]);
});

test("unclosed quote keeps the rest as the final field", () => {
  assert.deepEqual(parseCsvLine('"abc'), ["abc"]);
});

test("empty line and trailing comma keep empty fields", () => {
  assert.deepEqual(parseCsvLine(""), [""]);
  assert.deepEqual(parseCsvLine("a,"), ["a", ""]);
});
