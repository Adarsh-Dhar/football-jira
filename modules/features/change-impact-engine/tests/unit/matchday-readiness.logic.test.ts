import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { summarizeReadiness } from "../../services/matchday-readiness.logic.ts";

const plan = (o: Record<string, unknown>) => ({
  id: "p", title: "t", status: "open", department_key: "travel",
  due_on: "2026-12-20", jira_issue_key: null, jira_status: null, ...o,
}) as any;

describe("summarizeReadiness", () => {
  it("lists overdue blockers first and counts by department", () => {
    const r = summarizeReadiness([
      plan({ id: "a", due_on: "2026-12-25" }),
      plan({ id: "b", due_on: "2026-12-10", department_key: "kit" }),
      plan({ id: "c", status: "done" }),
      plan({ id: "d", status: "cancelled" }),
    ], "2026-12-19");
    assert.equal(r.outstanding, 2);
    assert.equal(r.overdue, 1);
    assert.equal(r.blockers[0]!.actionPlanId, "b");
    assert.equal(r.actionsCleared, false);
    assert.equal(r.counts.done, 1);
    const travel = r.departments.find((d) => d.department === "travel")!;
    assert.equal(travel.total, 2); // cancelled excluded
  });

  it("never claims sign-offs and clears only when nothing is outstanding", () => {
    const r = summarizeReadiness([plan({ status: "done" })], "2026-12-19");
    assert.equal(r.signOffsIncluded, false);
    assert.equal(r.actionsCleared, true);
  });
});
