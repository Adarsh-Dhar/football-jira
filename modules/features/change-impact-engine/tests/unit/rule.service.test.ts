import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RuleService } from "../../services/rule.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("RuleService", () => {
  it("creates a rule and lists it", async () => {
    const db = new FakeSqlClient();
    const service = new RuleService(db);

    const rule = await service.create(CLUB, "user-1", {
      name: "Injury escalation",
      triggerEvent: "player.injured",
      condition: { severity: "high" },
      actions: { createAssessment: true },
    });

    assert.equal(rule.status, "active");
    assert.equal(rule.triggerEvent, "player.injured");

    const list = await service.list(CLUB, { status: "active" });
    assert.equal(list.data.length, 1);
    assert.equal(list.meta.total, 1);
  });

  it("approve activates and reject disables a rule", async () => {
    const db = new FakeSqlClient();
    db.seed("impact_rules", [
      {
        id: "rule-1",
        club_id: CLUB,
        name: "Pending rule",
        trigger_event: "fixture.postponed",
        condition: {},
        actions: {},
        status: "disabled",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);

    const service = new RuleService(db);

    const approved = await service.approve(CLUB, "user-1", "rule-1");
    assert.equal(approved.status, "active");

    const rejected = await service.reject(CLUB, "user-1", "rule-1");
    assert.equal(rejected.status, "disabled");

    const types = db.outboxEvents().map((r) => r.event_type);
    assert.ok(types.includes("impact.rule.approved"));
    assert.ok(types.includes("impact.rule.rejected"));
  });

  it("404s for missing rules and other clubs", async () => {
    const db = new FakeSqlClient();
    const service = new RuleService(db);

    await assert.rejects(
      () => service.get("other-club", "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
