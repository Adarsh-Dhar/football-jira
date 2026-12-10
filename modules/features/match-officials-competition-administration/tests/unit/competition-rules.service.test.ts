import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CompetitionRulesService } from "../../services/competition-rules.service.ts";
import { COMP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedCompetitionRules(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "competition_rules-1",
    club_id: CLUB,
    competition: null,
    rule_key: null,
    version: null,
    rule_data: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comp_competition_rules", [row]);
  return row;
}

describe("CompetitionRulesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new CompetitionRulesService(db);

    const record = await service.create(CLUB, "user-1", {
      competition: "test-competition",
      ruleKey: "test-ruleKey",
      version: "test-version",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comp.competition_rules.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedCompetitionRules(db);
    const service = new CompetitionRulesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new CompetitionRulesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a active event", async () => {
    const db = new FakeSqlClient();
    seedCompetitionRules(db, { status: "draft" });
    const service = new CompetitionRulesService(db);

    const record = await service.approve(CLUB, "user-1", "competition_rules-1");

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.competition_rules.active"),
    );
  });

  it("Reject emits a active event", async () => {
    const db = new FakeSqlClient();
    seedCompetitionRules(db, { status: "draft" });
    const service = new CompetitionRulesService(db);

    const record = await service.reject(CLUB, "user-1", "competition_rules-1");

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.competition_rules.active"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedCompetitionRules(db, { status: "superseded" });
    const service = new CompetitionRulesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "competition_rules-1", {
          status: "superseded",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMP_ERROR_CODES.COMPETITION_RULES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedCompetitionRules(db, { status: "draft" });
    const service = new CompetitionRulesService(db);

    const record = await service.update(CLUB, "user-1", "competition_rules-1", {
      status: "active",
    });

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.competition_rules.active"),
    );
  });
});
