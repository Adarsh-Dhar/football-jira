import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { TrainingRestrictionService } from "../../services/training-restriction.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("TrainingRestrictionService", () => {
  it("creates an active restriction and lifts it", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingRestrictionService(db);

    const restriction = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      permittedActivity: "No pitch work",
      effectiveFrom: "2026-02-01",
      effectiveTo: "2026-02-15",
    });
    assert.equal(restriction.status, "active");

    const lifted = await service.update(CLUB, "user-1", restriction.id, {
      status: "lifted",
    });
    assert.equal(lifted.status, "lifted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.training_restriction.lifted"),
    );

    await assert.rejects(
      () => service.update(CLUB, "user-1", restriction.id, { status: "active" }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.TRAINING_RESTRICTION_INVALID_TRANSITION,

    );
  });

  it("rejects restrictions referencing an unknown injury", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingRestrictionService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: "player-1",
          injuryId: "missing",
          permittedActivity: "No pitch work",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.INJURY_NOT_FOUND,
    );
  });
});
