import test from "node:test";
import assert from "node:assert/strict";
import { runCostLabel } from "./runCostLabel.ts";

test("missing and invalid values show a dash", () => {
  assert.equal(runCostLabel(null), "—");
  assert.equal(runCostLabel(undefined), "—");
  assert.equal(runCostLabel(Number.NaN), "—");
});

test("zero and negative values show zero dollars", () => {
  assert.equal(runCostLabel(0), "$0.00");
  assert.equal(runCostLabel(-1), "$0.00");
});

test("tiny positive values show less than a cent", () => {
  assert.equal(runCostLabel(0.004), "<$0.01");
});

test("a cent and above show two decimals", () => {
  assert.equal(runCostLabel(0.01), "$0.01");
  assert.equal(runCostLabel(12.3), "$12.30");
});
