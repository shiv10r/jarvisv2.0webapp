import test from "node:test";
import assert from "node:assert/strict";
import { dryRunSummary } from "./dryRunSummary.ts";

test("empty list", () => {
  assert.equal(dryRunSummary([]), "Nothing to delete");
});

test("single root file", () => {
  assert.equal(dryRunSummary(["a.txt"]), "1 file in 1 folder");
});

test("multiple files across folders", () => {
  assert.equal(
    dryRunSummary(["src/a.ts", "src/b.ts", "docs/c.md"]),
    "3 files in 2 folders",
  );
});

test("normalises backslashes and removes duplicates", () => {
  assert.equal(dryRunSummary(["x\\y.ts", "x/y.ts"]), "1 file in 1 folder");
});
