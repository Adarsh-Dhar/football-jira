import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RegistrationsService } from "../../services/registrations.service.ts";
import { CEVENT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRegistrations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "registrations-1",
    club_id: CLUB,
    event_id: null,
    attendee_name: null,
    attendee_type: null,
    status: "registered",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("cevent_registrations", [row]);
  return row;
}

describe("RegistrationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RegistrationsService(db);

    const record = await service.create(CLUB, "user-1", {
      eventId: "test-eventId",
      attendeeName: "test-attendeeName",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "registered");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "cevent.registrations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRegistrations(db);
    const service = new RegistrationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RegistrationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRegistrations(db, { status: "cancelled" });
    const service = new RegistrationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "registrations-1", {
          status: "registered",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CEVENT_ERROR_CODES.REGISTRATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRegistrations(db, { status: "registered" });
    const service = new RegistrationsService(db);

    const record = await service.update(CLUB, "user-1", "registrations-1", {
      status: "attended",
    });

    assert.equal(record.status, "attended");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cevent.registrations.attended"),
    );
  });
});
