import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DecisionOptionService } from "../../services/decision-option.service.ts";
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
    context: null,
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

function seedOption(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "opt-1",
    club_id: CLUB,
    decision_id: "dec-1",
    option: "Back three",
    rationale: "Copes with two strikers",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_decision_options", [row]);
  return row;
}

describe("DecisionOptionService", () => {
  it("creates an option on a proposed decision", async () => {
    const db = new FakeSqlClient();
    seedDecision(db);
    const service = new DecisionOptionService(db);

    const option = await service.create(CLUB, "user-1", {
      decisionId: "dec-1",
      option: "Back three",
      rationale: "Copes with two strikers",
    });

    assert.equal(option.decisionId, "dec-1");
    assert.equal(db.outboxEvents().length, 1);
    assert.equal(
      db.outboxEvents()[0]!.event_type,
      "tact.decision_option.created",
    );
  });

  it("locks options once the decision is final", async () => {
    const db = new FakeSqlClient();
    seedDecision(db, { status: "approved" });
    const service = new DecisionOptionService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          decisionId: "dec-1",
          option: "Back three",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.DECISION_OPTION_DECISION_LOCKED,
    );
  });

  it("updates an option on a proposed decision", async () => {
    const db = new FakeSqlClient();
    seedDecision(db);
    seedOption(db);
    const service = new DecisionOptionService(db);

    const updated = await service.update(CLUB, "user-1", "opt-1", {
      rationale: "Updated rationale",
    });

    assert.equal(updated.rationale, "Updated rationale");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "tact.decision_option.updated"),
    );
  });

  it("returns not-found for unknown options", async () => {
    const db = new FakeSqlClient();
    const service = new DecisionOptionService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.DECISION_OPTION_NOT_FOUND,
    );
  });
});
