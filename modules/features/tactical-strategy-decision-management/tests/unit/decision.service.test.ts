import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DecisionService } from "../../services/decision.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDecision(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "dec-1",
    club_id: CLUB,
    title: "Switch to back three",
    context: "Opposition plays two strikers",
    decided_on: null,
    decision_maker_id: null,
    status: "proposed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_decisions", [row]);
  return row;
}

describe("DecisionService", () => {
  it("creates a proposed decision and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DecisionService(db);

    const decision = await service.create(CLUB, "user-1", {
      title: "Switch to back three",
      context: "Opposition plays two strikers",
    });

    assert.equal(decision.status, "proposed");
    assert.equal(db.outboxEvents().length, 1);
    assert.equal(db.outboxEvents()[0]!.event_type, "tact.decision.created");
  });

  it("approves a proposed decision and stamps decided_on/maker", async () => {
    const db = new FakeSqlClient();
    seedDecision(db);
    const service = new DecisionService(db);

    const decision = await service.approve(CLUB, "user-9", "dec-1");

    assert.equal(decision.status, "approved");
    assert.equal(decision.decisionMakerId, "user-9");
    assert.ok(decision.decidedOn);
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.decision.approved"),
    );
  });

  it("rejects a proposed decision", async () => {
    const db = new FakeSqlClient();
    seedDecision(db);
    const service = new DecisionService(db);

    const decision = await service.reject(CLUB, "user-1", "dec-1");

    assert.equal(decision.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.decision.rejected"),
    );
  });

  it("locks approved decisions against edits", async () => {
    const db = new FakeSqlClient();
    seedDecision(db, { status: "approved" });
    const service = new DecisionService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "dec-1", {
          title: "Changed title",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.DECISION_NOT_EDITABLE,
    );
  });

  it("rejects double approval", async () => {
    const db = new FakeSqlClient();
    seedDecision(db, { status: "rejected" });
    const service = new DecisionService(db);

    await assert.rejects(
      () => service.approve(CLUB, "user-1", "dec-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.DECISION_INVALID_TRANSITION,
    );
  });
});
