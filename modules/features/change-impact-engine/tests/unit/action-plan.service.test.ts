import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ActionPlanService } from "../../services/action-plan.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedPlan(db: FakeSqlClient, overrides: Record<string, unknown> = {}) {
  const row = {
    id: "plan-1",
    club_id: CLUB,
    assessment_id: "assessment-1",
    title: "Reconfirm travel and accommodation",
    owner_id: null,
    due_on: "2026-02-02",
    jira_issue_key: null,
    status: "open",
    created_at: "2026-02-01T00:00:00Z",
    updated_at: "2026-02-01T00:00:00Z",
    ...overrides,
  };
  db.seed("impact_action_plans", [row]);
  return row;
}

describe("ActionPlanService jira issue linking", () => {
  it("saves jiraIssueKey and returns it as jiraIssueKey", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new ActionPlanService(db);

    const updated = await service.update(CLUB, "user-1", "plan-1", {
      jiraIssueKey: "MD-123",
    });

    assert.equal(updated.jiraIssueKey, "MD-123");
    assert.equal(db.tables.impact_action_plans[0]!.jira_issue_key, "MD-123");
  });

  it("rejects replacing an existing Jira key with a different one", async () => {
    const db = new FakeSqlClient();
    seedPlan(db, { jira_issue_key: "MD-123" });
    const service = new ActionPlanService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "plan-1", {
          jiraIssueKey: "MD-999",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 409,
    );
    assert.equal(db.tables.impact_action_plans[0]!.jira_issue_key, "MD-123");
  });

  it("allows re-submitting the same Jira key (idempotent retry)", async () => {
    const db = new FakeSqlClient();
    seedPlan(db, { jira_issue_key: "MD-123" });
    const service = new ActionPlanService(db);

    const updated = await service.update(CLUB, "user-1", "plan-1", {
      jiraIssueKey: "MD-123",
      status: "in_progress",
    });

    assert.equal(updated.jiraIssueKey, "MD-123");
    assert.equal(updated.status, "in_progress");
  });
});
