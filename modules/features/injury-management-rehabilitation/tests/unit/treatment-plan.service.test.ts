import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { TreatmentPlanService } from "../../services/treatment-plan.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("TreatmentPlanService", () => {
  it("creates a draft plan and activates it", async () => {
    const db = new FakeSqlClient();
    db.seed("injury_injuries", [
      {
        id: "inj-1", club_id: CLUB, player_id: "player-1",
        occurred_on: "2026-01-10", location: null, classification_ref: null,
        status: "assessing",
        created_at: "2026-01-10T00:00:00.000Z",
        updated_at: "2026-01-10T00:00:00.000Z",
      },
    ]);
    const service = new TreatmentPlanService(db);

    const plan = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      planRef: "medical-platform://plans/abc",
    });
    assert.equal(plan.status, "draft");

    const active = await service.update(CLUB, "user-1", plan.id, {
      status: "active",
    });
    assert.equal(active.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.treatment_plan.activated"),
    );

    await assert.rejects(
      () => service.update(CLUB, "user-1", plan.id, { status: "draft" }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.TREATMENT_PLAN_INVALID_TRANSITION,

    );
  });
});
