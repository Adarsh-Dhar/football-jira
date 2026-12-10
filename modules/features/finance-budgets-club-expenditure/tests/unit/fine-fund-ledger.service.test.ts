import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FineFundLedgerService } from "../../services/fine-fund-ledger.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFineFundLedger(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "fine_fund_ledger-1",
    club_id: CLUB,
    entry_type: null,
    amount: null,
    description: null,
    fine_ref: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_fine_fund_ledger", [row]);
  return row;
}

describe("FineFundLedgerService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new FineFundLedgerService(db);

    const record = await service.create(CLUB, "user-1", {
      entryType: "test-entryType",
      amount: 1,
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.fine_fund_ledger.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedFineFundLedger(db);
    const service = new FineFundLedgerService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new FineFundLedgerService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
