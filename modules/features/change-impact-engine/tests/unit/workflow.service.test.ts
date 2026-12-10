import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { WorkflowTemplateService } from "../../services/workflow-template.service.ts";
import { WorkflowRunService } from "../../services/workflow-run.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTemplate(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "tpl-1",
    club_id: CLUB,
    name: "New Player Onboarding",
    trigger_event: "trial.converted_to_player",
    steps: [
      { key: "register", title: "Register player" },
      { key: "kit", title: "Issue kit" },
    ],
    status: "draft",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
  db.seed("impact_workflow_templates", [row]);
  return row;
}

describe("WorkflowTemplateService", () => {
  it("creates a template and validates steps", async () => {
    const db = new FakeSqlClient();
    const service = new WorkflowTemplateService(db);

    const template = await service.create(CLUB, "user-1", {
      name: "New Player Onboarding",
      triggerEvent: "trial.converted_to_player",
      steps: [
        { key: "s1", title: "Step one" },
        { key: "s2", title: "Step two" },
      ],
    });

    assert.equal(template.status, "draft");
    assert.equal(template.steps.length, 2);
    assert.equal(db.tables.impact_workflow_templates.length, 1);
    assert.equal(db.outboxEvents().length, 1);
  });

  it("rejects steps without key/title", async () => {
    const db = new FakeSqlClient();
    const service = new WorkflowTemplateService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          name: "Bad",
          steps: [{ key: "", title: "" }] as never,
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 422,
    );
  });

  it("enforces the draft -> active -> retired lifecycle", async () => {
    const db = new FakeSqlClient();
    seedTemplate(db);
    const service = new WorkflowTemplateService(db);

    const active = await service.update(
      CLUB,
      "user-1",
      "tpl-1",
      { status: "active" },
    );
    assert.equal(active.status, "active");

    const retired = await service.update(
      CLUB,
      "user-1",
      "tpl-1",
      { status: "retired" },
    );
    assert.equal(retired.status, "retired");

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "tpl-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 422,
    );
  });
});

describe("WorkflowRunService", () => {
  it("starts a run only for active templates", async () => {
    const db = new FakeSqlClient();
    seedTemplate(db, { status: "draft" });
    const service = new WorkflowRunService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          templateId: "tpl-1",
          subjectRef: "player:p-1",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 422,
    );

    db.tables.impact_workflow_templates[0]!.status = "active";
    const run = await service.create(CLUB, "user-1", {
      templateId: "tpl-1",
      subjectRef: "player:p-1",
    });

    assert.equal(run.status, "running");
    assert.equal(run.templateId, "tpl-1");
    assert.equal(run.startedAt !== null, true);
  });

  it("completes a running workflow and emits events", async () => {
    const db = new FakeSqlClient();
    seedTemplate(db, { status: "active" });
    db.seed("impact_workflow_runs", [
      {
        id: "run-1",
        club_id: CLUB,
        template_id: "tpl-1",
        subject_ref: "player:p-1",
        started_at: "2026-02-01T00:00:00Z",
        status: "running",
        created_at: "2026-02-01T00:00:00Z",
        updated_at: "2026-02-01T00:00:00Z",
      },
    ]);

    const service = new WorkflowRunService(db);
    const done = await service.update(
      CLUB,
      "user-1",
      "run-1",
      { status: "completed" },
    );
    assert.equal(done.status, "completed");

    const types = db.outboxEvents().map((r) => r.event_type);
    assert.ok(types.includes("impact.workflow_run.completed"));

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "run-1", {
          status: "running",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 422,
    );
  });

  it("rejects template reassignment", async () => {
    const db = new FakeSqlClient();
    seedTemplate(db, { status: "active" });
    db.seed("impact_workflow_templates", [
      {
        id: "tpl-2",
        club_id: CLUB,
        name: "Other",
        trigger_event: null,
        steps: [],
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);
    db.seed("impact_workflow_runs", [
      {
        id: "run-1",
        club_id: CLUB,
        template_id: "tpl-1",
        subject_ref: null,
        started_at: null,
        status: "running",
        created_at: "2026-02-01T00:00:00Z",
        updated_at: "2026-02-01T00:00:00Z",
      },
    ]);

    const service = new WorkflowRunService(db);
    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "run-1", {
          templateId: "tpl-2",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 422,
    );
  });
});
