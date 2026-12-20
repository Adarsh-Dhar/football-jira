import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { evaluateAttributes } from "../../utils/evaluation.utils.ts";

const STRIKER = [
  { key: "finishing", name: "Finishing", weight: 2, required: true },
  { key: "movement", name: "Movement", weight: 1, required: true },
  { key: "aerial", name: "Aerial ability", weight: 1, required: false },
];

describe("evaluateAttributes", () => {
  it("computes a weighted score from rated attributes", () => {
    const result = evaluateAttributes(STRIKER, [
      { key: "finishing", rating: 8 },
      { key: "movement", rating: 6 },
      { key: "aerial", rating: 10 },
    ]);
    // (8*2 + 6*1 + 10*1) / 4 = 32/4 = 8
    assert.equal(result.weightedScore, 8);
    assert.equal(result.complete, true);
    assert.equal(result.missingRequired.length, 0);
  });

  it("marks the evaluation incomplete while required attributes are missing", () => {
    const result = evaluateAttributes(STRIKER, [
      { key: "finishing", rating: 8 },
    ]);
    assert.equal(result.complete, false);
    assert.deepEqual(result.missingRequired, ["movement"]);
    // Weighted score still reflects what was rated.
    assert.equal(result.weightedScore, 8);
  });

  it("returns null weighted score when nothing is rated", () => {
    const result = evaluateAttributes(STRIKER, []);
    assert.equal(result.weightedScore, null);
    assert.equal(result.complete, false);
    assert.deepEqual(result.missingRequired, ["finishing", "movement"]);
  });

  it("reports unknown attribute keys instead of storing them", () => {
    const result = evaluateAttributes(STRIKER, [
      { key: "finishing", rating: 8 },
      { key: "movement", rating: 6 },
      { key: "not_a_template_attr", rating: 9 },
    ]);
    assert.deepEqual(result.unknownKeys, ["not_a_template_attr"]);
    // Unknown keys never enter the weighted score.
    assert.equal(result.weightedScore, 7.33);
  });

  it("preserves per-attribute comments", () => {
    const result = evaluateAttributes(STRIKER, [
      { key: "finishing", rating: 8, comment: "Clinical left foot" },
      { key: "movement", rating: 6 },
    ]);
    const finishing = result.ratings.find((r) => r.key === "finishing");
    assert.equal(finishing!.comment, "Clinical left foot");
    assert.equal(finishing!.rating, 8);
  });
});
