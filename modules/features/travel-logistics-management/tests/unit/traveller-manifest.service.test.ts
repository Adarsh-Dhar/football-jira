import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TravellerManifestService } from "../../services/traveller-manifest.service.ts";
import { LOGI_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTravellerManifest(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "traveller_manifest-1",
    club_id: CLUB,
    trip_id: null,
    person_id: null,
    person_type: null,
    status: "confirmed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("logi_traveller_manifest", [row]);
  return row;
}

describe("TravellerManifestService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TravellerManifestService(db);

    const record = await service.create(CLUB, "user-1", {
      tripId: "test-tripId",
      personId: "test-personId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "confirmed");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "logi.traveller_manifest.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTravellerManifest(db);
    const service = new TravellerManifestService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TravellerManifestService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedTravellerManifest(db, { status: "cancelled" });
    const service = new TravellerManifestService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "traveller_manifest-1", {
          status: "confirmed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === LOGI_ERROR_CODES.TRAVELLER_MANIFEST_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedTravellerManifest(db, { status: "confirmed" });
    const service = new TravellerManifestService(db);

    const record = await service.update(CLUB, "user-1", "traveller_manifest-1", {
      status: "cancelled",
    });

    assert.equal(record.status, "cancelled");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "logi.traveller_manifest.cancelled"),
    );
  });
});
