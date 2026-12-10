import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { VehiclesService } from "../../services/vehicles.service.ts";
import { FAC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedVehicles(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "vehicles-1",
    club_id: CLUB,
    registration: null,
    vehicle_type: null,
    next_service_on: null,
    status: "available",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fac_vehicles", [row]);
  return row;
}

describe("VehiclesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new VehiclesService(db);

    const record = await service.create(CLUB, "user-1", {
      registration: "test-registration",
      vehicleType: "test-vehicleType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "available");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fac.vehicles.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedVehicles(db);
    const service = new VehiclesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new VehiclesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedVehicles(db, { status: "maintenance" });
    const service = new VehiclesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "vehicles-1", {
          status: "maintenance",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FAC_ERROR_CODES.VEHICLES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedVehicles(db, { status: "available" });
    const service = new VehiclesService(db);

    const record = await service.update(CLUB, "user-1", "vehicles-1", {
      status: "in_use",
    });

    assert.equal(record.status, "in_use");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fac.vehicles.in_use"),
    );
  });
});
