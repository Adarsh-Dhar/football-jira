import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GuestsService } from "../../services/guests.service.ts";
import { CEVENT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedGuests(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "guests-1",
    club_id: CLUB,
    event_id: null,
    guest_name: null,
    organisation: null,
    invited_by: null,
    status: "invited",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("cevent_guests", [row]);
  return row;
}

describe("GuestsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new GuestsService(db);

    const record = await service.create(CLUB, "user-1", {
      eventId: "test-eventId",
      guestName: "test-guestName",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "invited");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "cevent.guests.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedGuests(db);
    const service = new GuestsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new GuestsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedGuests(db, { status: "attended" });
    const service = new GuestsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "guests-1", {
          status: "attended",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CEVENT_ERROR_CODES.GUESTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedGuests(db, { status: "invited" });
    const service = new GuestsService(db);

    const record = await service.update(CLUB, "user-1", "guests-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cevent.guests.confirmed"),
    );
  });
});
