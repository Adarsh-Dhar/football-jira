import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RepairsService } from "../../services/repairs.service.ts";
import { KIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRepairs(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "repairs-1",
    club_id: CLUB,
    item_id: null,
    issue: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("kit_repairs", [row]);
  return row;
}

describe("RepairsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RepairsService(db);

    const record = await service.create(CLUB, "user-1", {
      itemId: "test-itemId",
      issue: "test-issue",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "kit.repairs.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRepairs(db);
    const service = new RepairsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RepairsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRepairs(db, { status: "done" });
    const service = new RepairsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "repairs-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === KIT_ERROR_CODES.REPAIRS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRepairs(db, { status: "open" });
    const service = new RepairsService(db);

    const record = await service.update(CLUB, "user-1", "repairs-1", {
      status: "in_progress",
    });

    assert.equal(record.status, "in_progress");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "kit.repairs.in_progress"),
    );
  });
});
