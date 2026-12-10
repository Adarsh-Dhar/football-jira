import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { AvailabilityService } from "../../services/availability.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("AvailabilityService", () => {
  it("supersedes the previous current record on create", async () => {
    const db = new FakeSqlClient();
    db.seed("injury_availability", [
      {
        id: "av-1", club_id: CLUB, player_id: "player-1",
        availability_status: "unavailable", effective_from: "2026-01-01",
        expected_return_on: "2026-02-01", status: "current",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
    ]);
    const service = new AvailabilityService(db);

    const next = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      availabilityStatus: "restricted",
      effectiveFrom: "2026-02-02",
    });
    assert.equal(next.status, "current");
    assert.equal(next.availabilityStatus, "restricted");

    const old = db.tables.injury_availability.find((r) => r.id === "av-1");
    assert.equal(old?.status, "superseded");

    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.availability.changed"),
    );
  });

  it("rejects unknown availability statuses", async () => {
    const db = new FakeSqlClient();
    const service = new AvailabilityService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: "player-1",
          availabilityStatus: "maybe",
        }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.AVAILABILITY_INVALID_STATUS,

    );
  });
});
