import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeOperationalReadiness,
  summarizeMatchweekTasks,
  summarizeReadiness,
  summarizeSignoffs,
} from "../../services/matchday-readiness.logic.ts";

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

describe("matchweek readiness helpers", () => {
  const task = (o: Record<string, unknown>) => ({
    id: "t", title: "task", status: "open", department_id: null,
    due_at: null, ...o,
  }) as any;

  it("summarizes matchweek tasks with overdue blockers first", () => {
    const r = summarizeMatchweekTasks(
      [
        task({ id: "a", due_at: "2026-12-20T00:00:00.000Z" }),
        task({ id: "b", status: "blocked", due_at: "2026-12-10T00:00:00.000Z" }),
        task({ id: "c", status: "done" }),
      ],
      new Date("2026-12-19T00:00:00.000Z"),
    );
    assert.equal(r.total, 3);
    assert.equal(r.open, 1);
    assert.equal(r.blocked, 1);
    assert.equal(r.done, 1);
    assert.equal(r.outstanding, 2);
    assert.equal(r.overdue, 1);
    assert.equal(r.blockers[0]!.taskId, "b");
  });

  it("normalizes missing sign-offs to pending and lists unsigned departments", () => {
    const r = summarizeSignoffs(
      [
        { department: "medical", status: "signed", notes: null, decided_at: "2026-12-18T00:00:00.000Z" },
        { department: "travel", status: "declined", notes: "venue risk", decided_at: null },
      ],
      ["medical", "tactical", "travel", "security", "operations"],
    );
    assert.equal(r.signed, 1);
    assert.equal(r.declined, 1);
    assert.deepEqual(r.signedDepartments, ["medical"]);
    assert.deepEqual(r.declinedDepartments, ["travel"]);
    assert.deepEqual(r.pendingDepartments, ["tactical", "security", "operations"]);
    assert.equal(r.unsigned, 4);
    assert.equal(r.departments.find((d) => d.department === "tactical")!.recorded, false);
  });

  it("only returns Ready when work is closed and every department signed", () => {
    const actions = {
      asOf: "2026-12-19", signOffsIncluded: false, actionsCleared: true,
      outstanding: 0, overdue: 0,
      counts: { open: 0, in_progress: 0, waiting: 0, done: 1, cancelled: 0 },
      blockers: [], departments: [],
    } as any;
    const tasks = summarizeMatchweekTasks(
      [task({ status: "done" })],
      new Date("2026-12-19T00:00:00.000Z"),
    );
    const signOffs = summarizeSignoffs(
      ["medical", "tactical", "travel", "security", "operations"].map((department) => ({
        department, status: "signed", notes: null, decided_at: null,
      })),
      ["medical", "tactical", "travel", "security", "operations"],
    );
    const ready = computeOperationalReadiness({ hasMatchweek: true, tasks, signOffs, actions });
    assert.equal(ready.label, "Ready");

    const unsigned = summarizeSignoffs([], ["medical", "tactical", "travel", "security", "operations"]);
    const notReady = computeOperationalReadiness({ hasMatchweek: true, tasks, signOffs: unsigned, actions });
    assert.equal(notReady.label, "In progress");
    assert.equal(notReady.counts.unsignedSignOffs, 5);
  });
});
