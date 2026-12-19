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
  it("links jiraIssueKey only through a valid approval reservation", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new ActionPlanService(db);

    // No reservation at all: a first-time link is rejected.
    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "plan-1", {
          jiraIssueKey: "MD-123",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 409,
    );

    const grant = await service.beginJiraApproval(
      CLUB,
      "user-1",
      "plan-1",
    );
    assert.ok(grant.token);

    const updated = await service.update(CLUB, "user-1", "plan-1", {
      jiraIssueKey: "MD-123",
      jiraApprovalToken: grant.token,
    });

    assert.equal(updated.jiraIssueKey, "MD-123");
    assert.equal(db.tables.impact_action_plans[0]!.jira_issue_key, "MD-123");
    // Persisting the key releases the reservation.
    assert.equal(
      db.tables.impact_action_plans[0]!.jira_approval_token,
      null,
    );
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

describe("ActionPlanService jira approval reservation", () => {
  it("rejects a second reservation while a fresh lock exists - even for the same actor", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new ActionPlanService(db);

    const first = await service.beginJiraApproval(CLUB, "user-1", "plan-1");
    assert.ok(first.token);

    // Same actor, second session, no resume token: rejected.
    await assert.rejects(
      () => service.beginJiraApproval(CLUB, "user-1", "plan-1"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 409,
    );
    // Different actor: rejected too.
    await assert.rejects(
      () => service.beginJiraApproval(CLUB, "user-2", "plan-1"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 409,
    );
    // Token unchanged by the rejected attempts.
    assert.equal(
      db.tables.impact_action_plans[0]!.jira_approval_token,
      first.token,
    );
  });

  it("resumes a held reservation only for the same actor presenting the token", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new ActionPlanService(db);

    const first = await service.beginJiraApproval(CLUB, "user-1", "plan-1");

    // Wrong actor with the right token: still rejected.
    await assert.rejects(
      () =>
        service.beginJiraApproval(CLUB, "user-2", "plan-1", first.token),
      (error: unknown) =>
        error instanceof HttpError && error.status === 409,
    );
    // Same actor + token: idempotent resume.
    const resumed = await service.beginJiraApproval(
      CLUB,
      "user-1",
      "plan-1",
      first.token,
    );
    assert.equal(resumed.token, first.token);
    assert.equal(resumed.alreadyLinked, false);
  });

  it("returns the existing key without a new reservation", async () => {
    const db = new FakeSqlClient();
    seedPlan(db, { jira_issue_key: "MD-123" });
    const service = new ActionPlanService(db);

    const result = await service.beginJiraApproval(CLUB, "user-1", "plan-1");
    assert.equal(result.alreadyLinked, true);
    assert.equal(result.jiraIssueKey, "MD-123");
    assert.equal(result.token, null);
  });

  it("rejects approval on completed or cancelled plans", async () => {
    for (const status of ["done", "cancelled"] as const) {
      const db = new FakeSqlClient();
      seedPlan(db, { status });
      const service = new ActionPlanService(db);

      await assert.rejects(
        () => service.beginJiraApproval(CLUB, "user-1", "plan-1"),
        (error: unknown) =>
          error instanceof HttpError && error.status === 422,
      );

      // Nor can a Jira key be persisted directly.
      await assert.rejects(
        () =>
          service.update(CLUB, "user-1", "plan-1", {
            jiraIssueKey: "MD-123",
          }),
        (error: unknown) =>
          error instanceof HttpError && error.status === 422,
      );
    }
  });

  it("rejects a PATCH whose token does not match the reservation", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new ActionPlanService(db);

    await service.beginJiraApproval(CLUB, "user-1", "plan-1");

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "plan-1", {
          jiraIssueKey: "MD-123",
          jiraApprovalToken: "00000000-0000-4000-8000-000000000000",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 409,
    );
    assert.equal(
      db.tables.impact_action_plans[0]!.jira_issue_key,
      null,
    );
  });

  it("blocks cancellation and completion while an approval is in flight", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new ActionPlanService(db);

    // user-1 reserves the plan and is creating the Jira issue.
    await service.beginJiraApproval(CLUB, "user-1", "plan-1");

    // user-2 (or user-1 in another tab) cannot cancel or complete
    // the plan out from under the in-flight Jira creation.
    for (const status of ["cancelled", "done"] as const) {
      await assert.rejects(
        () => service.update(CLUB, "user-2", "plan-1", { status }),
        (error: unknown) =>
          error instanceof HttpError && error.status === 409,
      );
    }
    assert.equal(db.tables.impact_action_plans[0]!.status, "open");

    // Once the reservation is released the same transitions work.
    const current = db.tables.impact_action_plans[0]!;
    await service.releaseJiraApproval(
      CLUB,
      "plan-1",
      current.jira_approval_token,
    );
    const cancelled = await service.update(CLUB, "user-2", "plan-1", {
      status: "cancelled",
    });
    assert.equal(cancelled.status, "cancelled");
  });

  it("does not block transitions when the approval lock is stale", async () => {
    const db = new FakeSqlClient();
    const staleStart = new Date(
      Date.now() - 11 * 60 * 1000,
    ).toISOString();
    seedPlan(db, {
      jira_approval_token: "00000000-0000-4000-8000-0000000000aa",
      jira_approval_actor_id: "user-1",
      jira_approval_started_at: staleStart,
    });
    const service = new ActionPlanService(db);

    // Lock older than the TTL counts as abandoned: cancelling is fine.
    const updated = await service.update(CLUB, "user-2", "plan-1", {
      status: "cancelled",
    });
    assert.equal(updated.status, "cancelled");
  });

  it("release requires the reservation token", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new ActionPlanService(db);

    const grant = await service.beginJiraApproval(CLUB, "user-1", "plan-1");

    await assert.rejects(
      () => service.releaseJiraApproval(CLUB, "plan-1", "not-the-token"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 409,
    );

    await service.releaseJiraApproval(CLUB, "plan-1", grant.token!);
    assert.equal(
      db.tables.impact_action_plans[0]!.jira_approval_token,
      null,
    );
  });
});
