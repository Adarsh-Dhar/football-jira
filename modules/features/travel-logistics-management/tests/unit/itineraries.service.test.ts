import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ItinerariesService } from "../../services/itineraries.service.ts";
import { LOGI_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedItineraries(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "itineraries-1",
    club_id: CLUB,
    trip_id: null,
    title: null,
    items: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("logi_itineraries", [row]);
  return row;
}

describe("ItinerariesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ItinerariesService(db);

    const record = await service.create(CLUB, "user-1", {
      tripId: "test-tripId",
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "logi.itineraries.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedItineraries(db);
    const service = new ItinerariesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ItinerariesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedItineraries(db, { status: "published" });
    const service = new ItinerariesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "itineraries-1", {
          status: "published",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === LOGI_ERROR_CODES.ITINERARIES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedItineraries(db, { status: "draft" });
    const service = new ItinerariesService(db);

    const record = await service.update(CLUB, "user-1", "itineraries-1", {
      status: "published",
    });

    assert.equal(record.status, "published");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "logi.itineraries.published"),
    );
  });
});
