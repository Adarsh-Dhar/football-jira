import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TransfersService } from "../../services/transfers.service.ts";
import { LOGI_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTransfers(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "transfers-1",
    club_id: CLUB,
    trip_id: null,
    pickup_at: null,
    pickup_location: null,
    vehicle_ref: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("logi_transfers", [row]);
  return row;
}

describe("TransfersService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TransfersService(db);

    const record = await service.create(CLUB, "user-1", {
      tripId: "test-tripId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "logi.transfers.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTransfers(db);
    const service = new TransfersService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TransfersService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedTransfers(db, { status: "done" });
    const service = new TransfersService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "transfers-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === LOGI_ERROR_CODES.TRANSFERS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedTransfers(db, { status: "requested" });
    const service = new TransfersService(db);

    const record = await service.update(CLUB, "user-1", "transfers-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "logi.transfers.confirmed"),
    );
  });
});
