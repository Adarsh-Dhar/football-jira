import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FamilyTravelService } from "../../services/family-travel.service.ts";
import { ACCOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFamilyTravel(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "family_travel-1",
    club_id: CLUB,
    person_id: null,
    family_member_name: null,
    trip_id: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("accom_family_travel", [row]);
  return row;
}

describe("FamilyTravelService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new FamilyTravelService(db);

    const record = await service.create(CLUB, "user-1", {
      personId: "test-personId",
      familyMemberName: "test-familyMemberName",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "accom.family_travel.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedFamilyTravel(db);
    const service = new FamilyTravelService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new FamilyTravelService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedFamilyTravel(db, { status: "cancelled" });
    const service = new FamilyTravelService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "family_travel-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ACCOM_ERROR_CODES.FAMILY_TRAVEL_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedFamilyTravel(db, { status: "requested" });
    const service = new FamilyTravelService(db);

    const record = await service.update(CLUB, "user-1", "family_travel-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "accom.family_travel.confirmed"),
    );
  });
});
