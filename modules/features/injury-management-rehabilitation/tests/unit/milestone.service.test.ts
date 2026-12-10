import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { MilestoneService } from "../../services/milestone.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedInjury(db: FakeSqlClient) {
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

describe("MilestoneService", () => {
  it("creates a pending milestone and marks it achieved", async () => {
    const db = new FakeSqlClient();
    seedInjury(db);
    const service = new MilestoneService(db);

    const milestone = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      title: "Full training",
      targetOn: "2026-03-01",
    });
    assert.equal(milestone.status, "pending");

    const achieved = await service.update(CLUB, "user-1", milestone.id, {
      status: "achieved",
    });
    assert.equal(achieved.status, "achieved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.milestone.achieved"),
    );
  });
});
