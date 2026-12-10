import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TripsService } from "../../services/trips.service.ts";
import { LOGI_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTrips(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "trips-1",
    club_id: CLUB,
    title: null,
    trip_type: null,
    departs_at: null,
    returns_at: null,
    destination: null,
    status: "planning",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("logi_trips", [row]);
  return row;
}

describe("TripsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TripsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      tripType: "test-tripType",
      departsAt: "test-departsAt",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "planning");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "logi.trips.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTrips(db);
    const service = new TripsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TripsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedTrips(db, { status: "completed" });
    const service = new TripsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "trips-1", {
          status: "planning",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === LOGI_ERROR_CODES.TRIPS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedTrips(db, { status: "planning" });
    const service = new TripsService(db);

    const record = await service.update(CLUB, "user-1", "trips-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "logi.trips.confirmed"),
    );
  });
});
