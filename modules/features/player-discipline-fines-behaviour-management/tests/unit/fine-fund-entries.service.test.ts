import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FineFundEntriesService } from "../../services/fine-fund-entries.service.ts";
import { DISC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFineFundEntries(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "fine_fund_entries-1",
    club_id: CLUB,
    entry_type: null,
    amount: null,
    purpose: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("disc_fine_fund_entries", [row]);
  return row;
}

describe("FineFundEntriesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new FineFundEntriesService(db);

    const record = await service.create(CLUB, "user-1", {
      entryType: "test-entryType",
      amount: 1,
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "disc.fine_fund_entries.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedFineFundEntries(db);
    const service = new FineFundEntriesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new FineFundEntriesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
