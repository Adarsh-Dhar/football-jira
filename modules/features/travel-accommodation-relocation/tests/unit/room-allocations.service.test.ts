import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RoomAllocationsService } from "../../services/room-allocations.service.ts";
import { ACCOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRoomAllocations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "room_allocations-1",
    club_id: CLUB,
    reservation_id: null,
    person_id: null,
    room_label: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("accom_room_allocations", [row]);
  return row;
}

describe("RoomAllocationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RoomAllocationsService(db);

    const record = await service.create(CLUB, "user-1", {
      reservationId: "test-reservationId",
      personId: "test-personId",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "accom.room_allocations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRoomAllocations(db);
    const service = new RoomAllocationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RoomAllocationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
