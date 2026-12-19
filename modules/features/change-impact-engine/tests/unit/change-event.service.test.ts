import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ChangeEventService } from "../../services/change-event.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const OTHER_CLUB = "club-2";

function seedEvent(db: FakeSqlClient, overrides: Record<string, unknown> = {}) {
  const row = {
    id: "ce-1",
    club_id: CLUB,
    title: "Player injured in training",
    source_module: "academy-youth-development",
    source_ref: "evt-1",
    change_type: "player.injured",
    occurred_at: "2026-02-01T10:00:00Z",
    status: "detected",
    created_at: "2026-02-01T10:00:00Z",
    updated_at: "2026-02-01T10:00:00Z",
    ...overrides,
  };
  db.seed("impact_change_events", [row]);
  return row;
}

describe("ChangeEventService", () => {
  it("creates a change event and writes an outbox event", async () => {
    const db = new FakeSqlClient();
    const service = new ChangeEventService(db);

    const event = await service.create(CLUB, "user-1", {
      title: "Match postponed",
      sourceModule: "fixture-matchweek-manager",
      changeType: "fixture.postponed",
    });

    assert.equal(event.clubId, CLUB);
    // create() runs rule evaluation after the row commits and
    // advances the event to "analysed" in the same transaction as
    // the artefacts, so a successful create is never left
    // half-evaluated.
    assert.equal(event.status, "analysed");
    assert.equal(db.tables.impact_change_events.length, 1);

    const outbox = db.outboxEvents();
    const types = outbox.map((r) => r.event_type);
    assert.ok(types.includes("impact.change_event.detected"));
    assert.ok(types.includes("impact.change_event.analysed"));
  });

  it("evaluates matching rules and creates assessment artefacts", async () => {
    const db = new FakeSqlClient();
    db.seed("impact_rules", [
      {
        id: "rule-1",
        club_id: CLUB,
        name: "Injury rule",
        trigger_event: "player.injured",
        condition: { sourceModule: "academy-youth-development" },
        actions: {
          createAssessment: true,
          severity: "high",
          affectedModules: [
            {
              moduleKey: "medical-performance-coordination",
              requiredAction: "Open rehab plan",
            },
          ],
          actionPlans: [{ title: "Review training load", dueInDays: 3 }],
        },
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "rule-2",
        club_id: CLUB,
        name: "Disabled rule",
        trigger_event: "player.injured",
        condition: {},
        actions: { createAssessment: true },
        status: "disabled",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);

    const service = new ChangeEventService(db);
    await service.create(CLUB, undefined, {
      title: "Player injured in training",
      sourceModule: "academy-youth-development",
      changeType: "player.injured",
    });

    // Only the active rule fired: one assessment, one affected
    // module, one action plan.
    assert.equal(db.tables.impact_impact_assessments.length, 1);
    assert.equal(db.tables.impact_affected_modules.length, 1);
    assert.equal(db.tables.impact_action_plans.length, 1);

    const assessment = db.tables.impact_impact_assessments[0]!;
    assert.equal(assessment.severity, "high");
    assert.equal(assessment.status, "draft");

    // Outbox carries rule.matched + created events.
    const types = db
      .outboxEvents()
      .map((r) => r.event_type);
    assert.ok(types.includes("impact.rule.matched"));
    assert.ok(types.includes("impact.assessment.created"));
    assert.ok(types.includes("impact.affected_module.created"));
    assert.ok(types.includes("impact.action_plan.created"));
  });

  it("starts active workflow templates triggered by the change type", async () => {
    const db = new FakeSqlClient();
    db.seed("impact_workflow_templates", [
      {
        id: "tpl-1",
        club_id: CLUB,
        name: "New Player Onboarding",
        trigger_event: "trial.converted_to_player",
        steps: [{ key: "s1", title: "Register" }],
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "tpl-2",
        club_id: CLUB,
        name: "Draft template",
        trigger_event: "trial.converted_to_player",
        steps: [],
        status: "draft",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);

    const service = new ChangeEventService(db);
    await service.create(CLUB, undefined, {
      title: "Trialist signed",
      sourceModule: "academy-youth-development",
      changeType: "trial.converted_to_player",
    });

    assert.equal(db.tables.impact_workflow_runs.length, 1);
    const run = db.tables.impact_workflow_runs[0]!;
    assert.equal(run.template_id, "tpl-1");
    assert.equal(run.status, "running");
    assert.ok(String(run.subject_ref).startsWith("change-event:"));
  });

  it("deduplicates external ingestion on source ref", async () => {
    const db = new FakeSqlClient();
    const service = new ChangeEventService(db);

    const first = await service.ingestExternal(CLUB, {
      title: "Academy event",
      sourceModule: "academy-youth-development",
      sourceRef: "academy-event-1",
      changeType: "fixture.postponed",
      occurredAt: "2026-02-01T00:00:00Z",
    });
    const second = await service.ingestExternal(CLUB, {
      title: "Academy event",
      sourceModule: "academy-youth-development",
      sourceRef: "academy-event-1",
      changeType: "fixture.postponed",
    });

    assert.equal(first.deduplicated, false);
    assert.equal(second.deduplicated, true);
    assert.equal(second.event.id, first.event.id);
    assert.equal(db.tables.impact_change_events.length, 1);
  });

  it("enforces forward-only status transitions", async () => {
    const db = new FakeSqlClient();
    seedEvent(db);
    const service = new ChangeEventService(db);

    // detected -> closed is allowed (forward).
    const closed = await service.update(
      CLUB,
      "user-1",
      "ce-1",
      { status: "closed" },
    );
    assert.equal(closed.status, "closed");

    // closed is terminal.
    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "ce-1", {
          status: "detected",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 422,
    );
  });

  it("persists sourceEntityId and filters change events by it", async () => {
    const db = new FakeSqlClient();
    const service = new ChangeEventService(db);

    await service.ingestExternal(CLUB, {
      title: "fixt.fixture.rescheduled (Rovers)",
      sourceModule: "fixture-matchweek-manager",
      sourceRef: "evt-fix-1",
      sourceEntityId: "fixture-1",
      changeType: "fixture.rescheduled",
      occurredAt: "2026-02-01T00:00:00Z",
    });
    await service.ingestExternal(CLUB, {
      title: "fixt.fixture.postponed (United)",
      sourceModule: "fixture-matchweek-manager",
      sourceRef: "evt-fix-2",
      sourceEntityId: "fixture-2",
      changeType: "fixture.postponed",
      occurredAt: "2026-02-02T00:00:00Z",
    });

    const all = db.tables.impact_change_events;
    assert.equal(all.length, 2);
    assert.equal(all[0]!.source_entity_id, "fixture-1");
    assert.equal(all[1]!.source_entity_id, "fixture-2");

    const forFixture = await service.list(CLUB, {
      sourceModule: "fixture-matchweek-manager",
      sourceEntityId: "fixture-2",
    });
    assert.equal(forFixture.data.length, 1);
    assert.equal(forFixture.data[0]!.sourceEntityId, "fixture-2");
    assert.equal(forFixture.data[0]!.changeType, "fixture.postponed");
  });

  it("creates assessment, affected modules and action plans for a fixture reschedule", async () => {
    const db = new FakeSqlClient();
    db.seed("impact_rules", [
      {
        id: "rule-fixture",
        club_id: CLUB,
        name: "Fixture rescheduled — operational review",
        trigger_event: "fixture.rescheduled",
        condition: {},
        actions: {
          createAssessment: true,
          summary: "A fixture change requires operational review.",
          severity: "high",
          affectedModules: [
            {
              moduleKey: "travel-logistics-management",
              impactDescription: "Travel may no longer match.",
              requiredAction: "Reconfirm travel.",
            },
          ],
          actionPlans: [
            { title: "Reconfirm travel and accommodation", dueInDays: 1 },
          ],
        },
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);

    const service = new ChangeEventService(db);
    const { event } = await service.ingestExternal(CLUB, {
      title: "fixt.fixture.rescheduled (Rovers)",
      sourceModule: "fixture-matchweek-manager",
      sourceRef: "evt-fix-resched",
      sourceEntityId: "fixture-42",
      changeType: "fixture.rescheduled",
      occurredAt: "2026-02-01T00:00:00Z",
      foreignEvent: "fixt.fixture.rescheduled",
    });

    assert.equal(event.sourceEntityId, "fixture-42");
    assert.equal(db.tables.impact_impact_assessments.length, 1);
    assert.equal(db.tables.impact_affected_modules.length, 1);
    assert.equal(db.tables.impact_action_plans.length, 1);

    const assessment = db.tables.impact_impact_assessments[0]!;
    assert.equal(assessment.change_event_id, event.id);
    assert.equal(assessment.severity, "high");

    // The assessment is reachable through the changeEventId filter
    // the Changes tab uses.
    const { ImpactAssessmentService } = await import(
      "../../services/impact-assessment.service.ts"
    );
    const assessmentService = new ImpactAssessmentService(db);
    const listed = await assessmentService.list(CLUB, {
      changeEventId: event.id,
    });
    assert.equal(listed.data.length, 1);
    assert.equal(listed.data[0]!.id, assessment.id);
  });

  it("scopes reads by club", async () => {
    const db = new FakeSqlClient();
    seedEvent(db);
    const service = new ChangeEventService(db);

    await assert.rejects(
      () => service.get(OTHER_CLUB, "ce-1"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
