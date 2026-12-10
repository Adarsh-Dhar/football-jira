import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { BookingsService } from "../../services/bookings.service.ts";
import { LOGI_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedBookings(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "bookings-1",
    club_id: CLUB,
    trip_id: null,
    booking_type: null,
    provider: null,
    reference: null,
    starts_at: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("logi_bookings", [row]);
  return row;
}

describe("BookingsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new BookingsService(db);

    const record = await service.create(CLUB, "user-1", {
      tripId: "test-tripId",
      bookingType: "test-bookingType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "logi.bookings.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedBookings(db);
    const service = new BookingsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new BookingsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedBookings(db, { status: "cancelled" });
    const service = new BookingsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "bookings-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === LOGI_ERROR_CODES.BOOKINGS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedBookings(db, { status: "requested" });
    const service = new BookingsService(db);

    const record = await service.update(CLUB, "user-1", "bookings-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "logi.bookings.confirmed"),
    );
  });
});
