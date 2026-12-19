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
