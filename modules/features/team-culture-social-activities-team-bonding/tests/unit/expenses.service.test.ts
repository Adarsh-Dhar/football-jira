import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ExpensesService } from "../../services/expenses.service.ts";
import { CULTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedExpenses(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "expenses-1",
    club_id: CLUB,
    event_id: null,
    description: null,
    amount: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("culture_expenses", [row]);
  return row;
}

describe("ExpensesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ExpensesService(db);

    const record = await service.create(CLUB, "user-1", {
      eventId: "test-eventId",
      description: "test-description",
      amount: 1,
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "culture.expenses.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedExpenses(db);
    const service = new ExpensesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ExpensesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
