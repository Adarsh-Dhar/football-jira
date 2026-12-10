import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GamePlanService } from "../../services/game-plan.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedPlan(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "plan-1",
    club_id: CLUB,
    fixture_id: null,
    title: "High press plan",
    formation: "4-3-3",
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_game_plans", [row]);
  return row;
}

describe("GamePlanService", () => {
  it("creates a draft plan and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new GamePlanService(db);

    const plan = await service.create(CLUB, "user-1", {
      title: "High press plan",
      formation: "4-3-3",
    });

    assert.equal(plan.status, "draft");
    assert.equal(plan.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "tact.game_plan.created");
  });

  it("approves a draft plan and emits an approved event", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new GamePlanService(db);

    const plan = await service.approve(CLUB, "user-1", "plan-1");

    assert.equal(plan.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.game_plan.approved"),
    );
  });

  it("rejects approval back to draft", async () => {
    const db = new FakeSqlClient();
    seedPlan(db, { status: "approved" });
    const service = new GamePlanService(db);

    const plan = await service.reject(CLUB, "user-1", "plan-1");

    assert.equal(plan.status, "draft");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.game_plan.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedPlan(db, { status: "archived" });
    const service = new GamePlanService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "plan-1", {
          status: "approved",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.GAME_PLAN_INVALID_TRANSITION,
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new GamePlanService(db);

    await assert.rejects(
      () => service.get("other-club", "plan-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.GAME_PLAN_NOT_FOUND,
    );
  });
});
