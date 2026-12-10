import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { ClearanceService } from "../../services/clearance.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seed(db: FakeSqlClient) {
  db.seed("injury_injuries", [
    {
      id: "inj-1", club_id: CLUB, player_id: "player-1",
      occurred_on: "2026-01-10", location: null, classification_ref: null,
      status: "rehabilitating",
      created_at: "2026-01-10T00:00:00.000Z",
      updated_at: "2026-01-10T00:00:00.000Z",
    },
  ]);
}

describe("ClearanceService", () => {
  it("creates a pending clearance and approves it", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ClearanceService(db);

    const clearance = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      playerId: "player-1",
    });
    assert.equal(clearance.status, "pending");

    const approved = await service.approve(CLUB, "medic-1", clearance.id);
    assert.equal(approved.status, "cleared");
    assert.ok(approved.clearedOn);
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.clearance.approved"),
    );

    await assert.rejects(
      () => service.approve(CLUB, "medic-1", clearance.id),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.CLEARANCE_INVALID_TRANSITION,

    );
  });

  it("rejects duplicate pending clearances and player mismatch", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ClearanceService(db);

    await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      playerId: "player-1",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          injuryId: "inj-1",
          playerId: "player-1",
        }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.CLEARANCE_DUPLICATE,

    );

    db.seed("injury_injuries", [
      {
        id: "inj-2", club_id: CLUB, player_id: "player-2",
        occurred_on: "2026-01-11", location: null, classification_ref: null,
        status: "rehabilitating",
        created_at: "2026-01-11T00:00:00.000Z",
        updated_at: "2026-01-11T00:00:00.000Z",
      },
    ]);
    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          injuryId: "inj-2",
          playerId: "player-1",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("rejects a clearance decision on a withheld request", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ClearanceService(db);
    const clearance = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      playerId: "player-1",
    });

    const withheld = await service.reject(CLUB, "medic-1", clearance.id);
    assert.equal(withheld.status, "withheld");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.clearance.rejected"),
    );
  });
});
