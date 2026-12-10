import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { WorkflowRunsService } from "../../services/workflow-runs.service.ts";
import { AUTOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedWorkflowRuns(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "workflow_runs-1",
    club_id: CLUB,
    title: null,
    rule_id: null,
    subject_id: null,
    started_at: null,
    finished_at: null,
    status: "queued",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("autom_workflow_runs", [row]);
  return row;
}

describe("WorkflowRunsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new WorkflowRunsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "queued");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "autom.workflow_runs.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedWorkflowRuns(db);
    const service = new WorkflowRunsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new WorkflowRunsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedWorkflowRuns(db, { status: "completed" });
    const service = new WorkflowRunsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "workflow_runs-1", {
          status: "queued",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === AUTOM_ERROR_CODES.WORKFLOW_RUNS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedWorkflowRuns(db, { status: "queued" });
    const service = new WorkflowRunsService(db);

    const record = await service.update(CLUB, "user-1", "workflow_runs-1", {
      status: "running",
    });

    assert.equal(record.status, "running");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "autom.workflow_runs.running"),
    );
  });
});
