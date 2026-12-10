import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { RehabPlanService } from "../../services/rehab-plan.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("RehabPlanService", () => {
  it("creates and completes a rehab plan", async () => {
    const db = new FakeSqlClient();
    db.seed("injury_injuries", [
      {
        id: "inj-1", club_id: CLUB, player_id: "player-1",
        occurred_on: "2026-01-10", location: null, classification_ref: null,
        status: "rehabilitating",
        created_at: "2026-01-10T00:00:00.000Z",
        updated_at: "2026-01-10T00:00:00.000Z",
      },
    ]);
    const service = new RehabPlanService(db);

    const plan = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      title: "ACL rehab",
    });
    assert.equal(plan.status, "draft");

    await service.update(CLUB, "user-1", plan.id, { status: "active" });
    const done = await service.update(CLUB, "user-1", plan.id, {
      status: "completed",
    });
    assert.equal(done.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.rehab_plan.completed"),
    );
  });
});
