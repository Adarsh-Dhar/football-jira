import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  jiraStateFromIssue,
  needsCanonicalFetch,
  planJiraPatch,
} from "../../services/jira-sync.logic.ts";

const issue = (over: Record<string, unknown> = {}) => ({
  id: "10001",
  key: "MDC-102",
  fields: {
    status: { name: "In Progress", statusCategory: { key: "indeterminate" } },
    assignee: { accountId: "5b10ac8d82e05b22cc7d4ef5" },
    duedate: "2026-12-24",
    ...over,
  },
});

describe("jiraStateFromIssue", () => {
  it("normalises an event payload", () => {
    const s = jiraStateFromIssue(issue())!;
    assert.equal(s.key, "MDC-102");
    assert.equal(s.statusCategory, "indeterminate");
    assert.equal(s.assigneeAccountId, "5b10ac8d82e05b22cc7d4ef5");
    assert.equal(s.dueOn, "2026-12-24");
    assert.equal(needsCanonicalFetch(s), false);
  });

  it("treats explicit null assignee/duedate as cleared, absent as unknown", () => {
    const cleared = jiraStateFromIssue(issue({ assignee: null, duedate: null }))!;
    assert.equal(cleared.assigneeAccountId, null);
    assert.equal(cleared.dueOn, null);

    const thin = jiraStateFromIssue({ key: "MDC-1", fields: {} })!;
    assert.equal(thin.assigneeAccountId, undefined);
    assert.equal(needsCanonicalFetch(thin), true);
  });

  it("rejects malformed keys", () => {
    assert.equal(jiraStateFromIssue({ key: "bad key" }), null);
    assert.equal(jiraStateFromIssue(null), null);
  });
});

describe("planJiraPatch", () => {
  it("Jira Done completes the plan but nothing else", () => {
    const p = planJiraPatch(
      { status: "in_progress" },
      jiraStateFromIssue(
        issue({ status: { name: "Done", statusCategory: { key: "done" } } }),
      )!,
    );
    assert.equal(p.planStatus, "done");
    assert.equal(p.jiraStatus, "Done");
    assert.deepEqual(
      Object.keys(p).filter((k) => /signoff|ready/i.test(k)),
      [],
    );
  });

  it("never moves terminal plans", () => {
    for (const status of ["done", "cancelled"]) {
      const p = planJiraPatch(
        { status },
        jiraStateFromIssue(issue())!,
      );
      assert.equal(p.planStatus, undefined);
    }
  });

  it("does not unpark a waiting plan when Jira is 'new'", () => {
    const p = planJiraPatch(
      { status: "waiting" },
      jiraStateFromIssue(
        issue({ status: { name: "To Do", statusCategory: { key: "new" } } }),
      )!,
    );
    assert.equal(p.planStatus, undefined);
  });

  it("is idempotent when status already matches", () => {
    const p = planJiraPatch({ status: "in_progress" }, jiraStateFromIssue(issue())!);
    assert.equal(p.planStatus, undefined);
  });

  it("flags deleted issues for review without touching status or key", () => {
    const p = planJiraPatch({ status: "open" }, { key: "MDC-9", deleted: true });
    assert.deepEqual(p, { needsReview: true });
  });

  it("clears the review flag on a later live update", () => {
    const p = planJiraPatch({ status: "open" }, jiraStateFromIssue(issue())!);
    assert.equal(p.needsReview, false);
  });
});

import { eventTimeFromPayload, isStaleEvent } from "../../services/jira-sync.logic.ts";

describe("event ordering and reopen handling", () => {
  it("drops events older than the newest applied one, applies equal/newer", () => {
    assert.equal(isStaleEvent(2000, 1000), true);
    assert.equal(isStaleEvent(2000, 2000), false);
    assert.equal(isStaleEvent(2000, 3000), false);
    assert.equal(isStaleEvent(null, 1000), false);
    assert.equal(isStaleEvent(2000, undefined), false);
  });

  it("reads event time from the payload when present", () => {
    assert.equal(eventTimeFromPayload({ timestamp: 1700000000000 }), 1700000000000);
    assert.equal(
      eventTimeFromPayload({ issue: { fields: { updated: "2026-12-01T10:00:00.000+0000" } } }),
      Date.parse("2026-12-01T10:00:00.000+0000"),
    );
    assert.equal(eventTimeFromPayload({}), undefined);
  });

  it("flags a completed plan whose Jira issue was reopened, without reopening it", () => {
    const p = planJiraPatch(
      { status: "done" },
      jiraStateFromIssue(issue())!, // indeterminate
    );
    assert.equal(p.needsReview, true);
    assert.equal(p.planStatus, undefined);
  });

  it("carries the event time into the patch", () => {
    const s = { ...jiraStateFromIssue(issue())!, eventAt: 123 };
    assert.equal(planJiraPatch({ status: "open" }, s).eventAt, 123);
  });
});
