import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TreatmentRoomService } from "../../services/treatment-room.service.ts";
import { SupplyService } from "../../services/supply.service.ts";
import { MEDP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("TreatmentRoomService", () => {
  it("books a room and emits medp.treatment_room.booked", async () => {
    const db = new FakeSqlClient();
    const service = new TreatmentRoomService(db);

    const booking = await service.create(CLUB, "user-1", {
      room: "physio-room-1",
      startsAt: "2026-03-10T09:00:00.000Z",
      endsAt: "2026-03-10T10:00:00.000Z",
    });

    assert.equal(booking.status, "booked");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.treatment_room.booked"),
    );
  });

  it("rejects inverted windows", async () => {
    const db = new FakeSqlClient();
    const service = new TreatmentRoomService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          room: "physio-room-1",
          startsAt: "2026-03-10T10:00:00.000Z",
          endsAt: "2026-03-10T09:00:00.000Z",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MEDP_ERROR_CODES.TREATMENT_ROOM_INVALID_WINDOW,
    );
  });

  it("rejects overlapping bookings for the same room", async () => {
    const db = new FakeSqlClient();
    const service = new TreatmentRoomService(db);

    await service.create(CLUB, "user-1", {
      room: "physio-room-1",
      startsAt: "2026-03-10T09:00:00.000Z",
      endsAt: "2026-03-10T10:00:00.000Z",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          room: "physio-room-1",
          startsAt: "2026-03-10T09:30:00.000Z",
          endsAt: "2026-03-10T10:30:00.000Z",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MEDP_ERROR_CODES.TREATMENT_ROOM_OVERLAP,
    );
  });

  it("allows the same window in a different room", async () => {
    const db = new FakeSqlClient();
    const service = new TreatmentRoomService(db);

    await service.create(CLUB, "user-1", {
      room: "physio-room-1",
      startsAt: "2026-03-10T09:00:00.000Z",
      endsAt: "2026-03-10T10:00:00.000Z",
    });

    const other = await service.create(CLUB, "user-1", {
      room: "gym-room-2",
      startsAt: "2026-03-10T09:00:00.000Z",
      endsAt: "2026-03-10T10:00:00.000Z",
    });
    assert.equal(other.status, "booked");
  });

  it("releases a booking", async () => {
    const db = new FakeSqlClient();
    const service = new TreatmentRoomService(db);

    const created = await service.create(CLUB, "user-1", {
      room: "physio-room-1",
      startsAt: "2026-03-10T09:00:00.000Z",
      endsAt: "2026-03-10T10:00:00.000Z",
    });

    const released = await service.update(CLUB, "user-1", created.id, {
      status: "released",
    });
    assert.equal(released.status, "released");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.treatment_room.released"),
    );
  });
});

describe("SupplyService", () => {
  it("creates a supply item and flags low stock", async () => {
    const db = new FakeSqlClient();
    const service = new SupplyService(db);

    const supply = await service.create(CLUB, "user-1", {
      item: "taping",
      quantity: 4,
      reorderLevel: 10,
    });

    assert.equal(supply.lowStock, true);
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.supply.created"),
    );
  });

  it("rejects negative quantities", async () => {
    const db = new FakeSqlClient();
    const service = new SupplyService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          item: "taping",
          quantity: -1,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MEDP_ERROR_CODES.SUPPLY_INVALID_QUANTITY,
    );
  });
});
