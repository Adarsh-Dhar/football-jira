import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ReservationsService } from "../../services/reservations.service.ts";
import { ACCOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedReservations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "reservations-1",
    club_id: CLUB,
    accommodation_id: null,
    trip_id: null,
    check_in: null,
    check_out: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("accom_reservations", [row]);
  return row;
}

describe("ReservationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ReservationsService(db);

    const record = await service.create(CLUB, "user-1", {
      accommodationId: "test-accommodationId",
      checkIn: "test-checkIn",
      checkOut: "test-checkOut",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "accom.reservations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedReservations(db);
    const service = new ReservationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ReservationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a cancelled event", async () => {
    const db = new FakeSqlClient();
    seedReservations(db, { status: "requested" });
    const service = new ReservationsService(db);

    const record = await service.approve(CLUB, "user-1", "reservations-1");

    assert.equal(record.status, "cancelled");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "accom.reservations.cancelled"),
    );
  });

  it("Reject emits a cancelled event", async () => {
    const db = new FakeSqlClient();
    seedReservations(db, { status: "requested" });
    const service = new ReservationsService(db);

    const record = await service.reject(CLUB, "user-1", "reservations-1");

    assert.equal(record.status, "cancelled");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "accom.reservations.cancelled"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedReservations(db, { status: "cancelled" });
    const service = new ReservationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "reservations-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ACCOM_ERROR_CODES.RESERVATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedReservations(db, { status: "requested" });
    const service = new ReservationsService(db);

    const record = await service.update(CLUB, "user-1", "reservations-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "accom.reservations.confirmed"),
    );
  });
});
