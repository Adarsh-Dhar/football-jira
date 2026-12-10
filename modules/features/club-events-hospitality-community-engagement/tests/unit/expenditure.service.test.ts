import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ExpenditureService } from "../../services/expenditure.service.ts";
import { CEVENT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedExpenditure(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "expenditure-1",
    club_id: CLUB,
    event_id: null,
    description: null,
    amount: null,
    currency: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("cevent_expenditure", [row]);
  return row;
}

describe("ExpenditureService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ExpenditureService(db);

    const record = await service.create(CLUB, "user-1", {
      eventId: "test-eventId",
      description: "test-description",
      amount: 1,
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "cevent.expenditure.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedExpenditure(db);
    const service = new ExpenditureService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ExpenditureService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
