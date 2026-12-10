import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RsvpsService } from "../../services/rsvps.service.ts";
import { CULTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRsvps(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "rsvps-1",
    club_id: CLUB,
    event_id: null,
    person_id: null,
    status: "invited",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("culture_rsvps", [row]);
  return row;
}

describe("RsvpsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RsvpsService(db);

    const record = await service.create(CLUB, "user-1", {
      eventId: "test-eventId",
      personId: "test-personId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "invited");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "culture.rsvps.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRsvps(db);
    const service = new RsvpsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RsvpsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRsvps(db, { status: "cancelled" });
    const service = new RsvpsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "rsvps-1", {
          status: "invited",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CULTURE_ERROR_CODES.RSVPS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRsvps(db, { status: "invited" });
    const service = new RsvpsService(db);

    const record = await service.update(CLUB, "user-1", "rsvps-1", {
      status: "accepted",
    });

    assert.equal(record.status, "accepted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "culture.rsvps.accepted"),
    );
  });
});
