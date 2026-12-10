import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DecisionRightsService } from "../../services/decision-rights.service.ts";
import { GOV_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDecisionRights(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "decision_rights-1",
    club_id: CLUB,
    decision_type: null,
    role_id: null,
    approval_level: null,
    limit_amount: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("gov_decision_rights", [row]);
  return row;
}

describe("DecisionRightsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DecisionRightsService(db);

    const record = await service.create(CLUB, "user-1", {
      decisionType: "test-decisionType",
      roleId: "test-roleId",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "gov.decision_rights.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDecisionRights(db);
    const service = new DecisionRightsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DecisionRightsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
