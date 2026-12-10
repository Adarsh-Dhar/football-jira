import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { LaundryBatchesService } from "../../services/laundry-batches.service.ts";
import { KIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedLaundryBatches(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "laundry_batches-1",
    club_id: CLUB,
    label: null,
    received_on: null,
    status: "received",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("kit_laundry_batches", [row]);
  return row;
}

describe("LaundryBatchesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new LaundryBatchesService(db);

    const record = await service.create(CLUB, "user-1", {
      label: "test-label",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "received");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "kit.laundry_batches.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedLaundryBatches(db);
    const service = new LaundryBatchesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new LaundryBatchesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedLaundryBatches(db, { status: "ready" });
    const service = new LaundryBatchesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "laundry_batches-1", {
          status: "ready",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === KIT_ERROR_CODES.LAUNDRY_BATCHES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedLaundryBatches(db, { status: "received" });
    const service = new LaundryBatchesService(db);

    const record = await service.update(CLUB, "user-1", "laundry_batches-1", {
      status: "washing",
    });

    assert.equal(record.status, "washing");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "kit.laundry_batches.washing"),
    );
  });
});
