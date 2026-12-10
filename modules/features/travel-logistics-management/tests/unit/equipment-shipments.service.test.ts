import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { EquipmentShipmentsService } from "../../services/equipment-shipments.service.ts";
import { LOGI_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedEquipmentShipments(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "equipment_shipments-1",
    club_id: CLUB,
    trip_id: null,
    description: null,
    status: "packed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("logi_equipment_shipments", [row]);
  return row;
}

describe("EquipmentShipmentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new EquipmentShipmentsService(db);

    const record = await service.create(CLUB, "user-1", {
      tripId: "test-tripId",
      description: "test-description",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "packed");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "logi.equipment_shipments.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedEquipmentShipments(db);
    const service = new EquipmentShipmentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new EquipmentShipmentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedEquipmentShipments(db, { status: "delivered" });
    const service = new EquipmentShipmentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "equipment_shipments-1", {
          status: "delivered",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === LOGI_ERROR_CODES.EQUIPMENT_SHIPMENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedEquipmentShipments(db, { status: "packed" });
    const service = new EquipmentShipmentsService(db);

    const record = await service.update(CLUB, "user-1", "equipment_shipments-1", {
      status: "in_transit",
    });

    assert.equal(record.status, "in_transit");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "logi.equipment_shipments.in_transit"),
    );
  });
});
