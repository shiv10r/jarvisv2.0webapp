import test from "node:test";
import assert from "node:assert/strict";
import { initials } from "./initials.ts";

test("two words produce two uppercase initials", () => {
  assert.equal(initials("Ada Lovelace"), "AL");
});

test("one word produces one uppercase initial", () => {
  assert.equal(initials("ada"), "A");
  assert.equal(initials("éclair"), "É");
});

test("first and last words are used", () => {
  assert.equal(initials(" john q public "), "JP");
});

test("empty input returns a question mark", () => {
  assert.equal(initials(""), "?");
  assert.equal(initials("   "), "?");
});

test("extra whitespace is ignored", () => {
  assert.equal(initials("Ada  \t Lovelace"), "AL");
});

test("digits are kept in initials", () => {
  assert.equal(initials("2nd Floor"), "2F");
});
