import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildComparison,
  type ComparisonReportInput,
} from "../../utils/comparison.utils.ts";

function report(
  id: string,
  targetId: string,
  recommendation: string,
  ratings: ComparisonReportInput["ratings"],
): ComparisonReportInput {
  return {
    id, targetId, authorId: `author-${id}`, authorName: `Scout ${id}`,
    assignmentId: null, recommendation, confidence: "high",
    strengths: null, weaknesses: null, summary: null,
    submittedAt: "2026-12-01T00:00:00.000Z", ratings,
  };
}

describe("buildComparison", () => {
  it("averages ratings across scouts and reports min/max/spread", () => {
    const result = buildComparison(["a", "b"], [
      report("1", "a", "recommend", { passing: 8, firstTouch: 9 }),
      report("2", "a", "recommend", { passing: 6 }),
      report("3", "b", "monitor", { passing: 5 }),
    ]);
    const a = result.targets[0]!;
    assert.equal(a.reportCount, 2);
    assert.deepEqual(a.ratings.passing, { average: 7, min: 6, max: 8, count: 2, spread: 2 });
    assert.equal(a.ratings.firstTouch.count, 1);
    assert.equal(a.ratings.firstTouch.spread, null);
    assert.equal(a.ratings.finishing.average, null);
  });

  it("leaves a player with no submitted reports empty instead of inventing ratings", () => {
    const result = buildComparison(["a", "b"], [report("1", "a", "recommend", { passing: 8 })]);
    const b = result.targets[1]!;
    assert.equal(b.reportCount, 0);
    assert.equal(b.overallAverage, null);
    assert.equal(b.conflict, false);
    assert.deepEqual(result.leaders.passing, ["a"]);
  });

  it("flags recommend vs do-not-recommend as conflicting opinions", () => {
    const result = buildComparison(["a", "b"], [
      report("1", "a", "recommend", { passing: 8 }),
      report("2", "a", "do_not_recommend", { passing: 7 }),
    ]);
    const a = result.targets[0]!;
    assert.equal(a.conflict, true);
    assert.match(a.conflictReasons[0]!, /disagree/i);
    assert.deepEqual(a.recommendations, { recommend: 1, monitor: 0, do_not_recommend: 1 });
  });

  it("flags a wide rating spread but not a narrow one", () => {
    const wide = buildComparison(["a", "b"], [
      report("1", "a", "monitor", { finishing: 9 }),
      report("2", "a", "monitor", { finishing: 5 }),
    ]);
    assert.equal(wide.targets[0]!.conflict, true);
    const narrow = buildComparison(["a", "b"], [
      report("1", "a", "monitor", { finishing: 8 }),
      report("2", "a", "monitor", { finishing: 6 }),
    ]);
    assert.equal(narrow.targets[0]!.conflict, false);
  });

  it("lists every leader on a tie", () => {
    const result = buildComparison(["a", "b"], [
      report("1", "a", "monitor", { mental: 7 }),
      report("2", "b", "monitor", { mental: 7 }),
    ]);
    assert.deepEqual(result.leaders.mental, ["a", "b"]);
  });
});

describe("buildComparison - positional templates (v27)", () => {
  const templateReport = (
    id: string,
    targetId: string,
    attrs: { key: string; rating: number; name?: string }[],
    extra: Partial<ComparisonReportInput> = {},
  ): ComparisonReportInput => ({
    id,
    targetId,
    authorId: `author-${id}`,
    authorName: `Scout ${id}`,
    assignmentId: null,
    recommendation: "monitor",
    confidence: "high",
    strengths: null,
    weaknesses: null,
    summary: null,
    submittedAt: "2026-12-01T00:00:00.000Z",
    ratings: {},
    templateId: "tpl-1",
    templateVersion: 1,
    templatePositionKey: "striker",
    weightedScore: 7,
    attributeRatings: attrs.map((a) => ({
      key: a.key,
      name: a.name ?? a.key,
      rating: a.rating,
      comment: null,
    })),
    ...extra,
  });

  it("compares matching template attributes with scout attribution", () => {
    const result = buildComparison(["a"], [
      templateReport("1", "a", [{ key: "finishing", rating: 8 }, { key: "movement", rating: 6 }]),
      templateReport("2", "a", [{ key: "finishing", rating: 5 }]),
    ]);
    const t = result.targets[0]!;
    assert.equal(t.attributes.finishing!.count, 2);
    assert.equal(t.attributes.finishing!.spread, 3);
    assert.equal(t.attributes.finishing!.ratings.length, 2);
    assert.equal(t.attributes.movement!.count, 1);
    assert.equal(t.weightedScore!.count, 2);
  });

  it("warns when a player's reports span template versions", () => {
    const result = buildComparison(["a"], [
      templateReport("1", "a", [{ key: "finishing", rating: 8 }]),
      templateReport("2", "a", [{ key: "finishing", rating: 7 }], {
        templateVersion: 2,
      }),
    ]);
    const t = result.targets[0]!;
    assert.ok(t.templateWarning);
    // Weighted scores from mixed versions are not comparable.
    assert.equal(t.weightedScore, null);
  });

  it("warns when compared players use different positional templates", () => {
    const result = buildComparison(["a", "b"], [
      templateReport("1", "a", [{ key: "finishing", rating: 8 }]),
      templateReport("2", "b", [{ key: "tackling", rating: 7 }], {
        templateId: "tpl-2",
        templatePositionKey: "centre_back",
      }),
    ]);
    assert.equal(result.mixedTemplates, true);
    assert.ok(result.templateWarnings.length > 0);
  });

  it("never fills missing attribute evaluations with zero", () => {
    const result = buildComparison(["a"], [
      templateReport("1", "a", [{ key: "finishing", rating: 8 }]),
    ]);
    const attrs = result.targets[0]!.attributes;
    assert.equal(attrs.finishing!.average, 8);
    assert.equal(attrs.movement, undefined);
  });
});
