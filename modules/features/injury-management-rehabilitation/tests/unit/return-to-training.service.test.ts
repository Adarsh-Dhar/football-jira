import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { ReturnToTrainingService } from "../../services/return-to-training.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedInjury(db: FakeSqlClient) {
  db.seed("injury_injuries", [
    {
      id: "inj-1", club_id: CLUB, player_id: "player-1",
      occurred_on: "2026-01-10", location: null, classification_ref: null,
      status: "modified_training",
      created_at: "2026-01-10T00:00:00.000Z",
      updated_at: "2026-01-10T00:00:00.000Z",
    },
  ]);
}

describe("ReturnToTrainingService", () => {
  it("walks planned -> in_progress -> completed", async () => {
    const db = new FakeSqlClient();
    seedInjury(db);
    const service = new ReturnToTrainingService(db);

    const stage = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      stage: "light",
      plannedOn: "2026-02-10",
    });
    assert.equal(stage.status, "planned");

    const started = await service.update(CLUB, "user-1", stage.id, {
      status: "in_progress",
    });
    assert.equal(started.status, "in_progress");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.return_to_training.stage_started"),
    );

    const done = await service.update(CLUB, "user-1", stage.id, {
      status: "completed",
    });
    assert.equal(done.status, "completed");
  });
});
