import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ObligationService } from "../../services/obligation.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedObligation(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "o-1",
    club_id: CLUB,
    title: "Image rights bonus",
    contract_id: null,
    obligation_type: null,
    due_on: null,
    status: "pending",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_obligations", [row]);
  return row;
}

describe("ObligationService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ObligationService(db);

    const obligation = await service.create(CLUB, "user-1", { title: "Image rights bonus" });

    assert.equal(obligation.clubId, CLUB);
    assert.equal(obligation.status, "pending");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.obligation.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedObligation(db);
    const service = new ObligationService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ObligationService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });


  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedObligation(db, { status: "met" });
    const service = new ObligationService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "o-1", {
          status: "met",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.OBLIGATION_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedObligation(db, { status: "pending" });
    const service = new ObligationService(db);

    const obligation = await service.update(CLUB, "user-1", "o-1", {
      status: "met",
    });

    assert.equal(obligation.status, "met");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.obligation.met"),
    );
  });
});
