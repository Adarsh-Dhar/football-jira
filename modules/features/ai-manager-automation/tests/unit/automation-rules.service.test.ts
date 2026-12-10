import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AutomationRulesService } from "../../services/automation-rules.service.ts";
import { AUTOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAutomationRules(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "automation_rules-1",
    club_id: CLUB,
    title: null,
    trigger_event: null,
    definition: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("autom_automation_rules", [row]);
  return row;
}

describe("AutomationRulesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AutomationRulesService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "autom.automation_rules.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAutomationRules(db);
    const service = new AutomationRulesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AutomationRulesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedAutomationRules(db, { status: "draft" });
    const service = new AutomationRulesService(db);

    const record = await service.approve(CLUB, "user-1", "automation_rules-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "autom.automation_rules.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAutomationRules(db, { status: "disabled" });
    const service = new AutomationRulesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "automation_rules-1", {
          status: "disabled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === AUTOM_ERROR_CODES.AUTOMATION_RULES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAutomationRules(db, { status: "draft" });
    const service = new AutomationRulesService(db);

    const record = await service.update(CLUB, "user-1", "automation_rules-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "autom.automation_rules.approved"),
    );
  });
});
