import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MealPlansService } from "../../services/meal-plans.service.ts";
import { NUTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMealPlans(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "meal_plans-1",
    club_id: CLUB,
    title: null,
    plan_date: null,
    meal_type: null,
    audience: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("nutr_meal_plans", [row]);
  return row;
}

describe("MealPlansService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MealPlansService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      planDate: "test-planDate",
      mealType: "test-mealType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "nutr.meal_plans.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMealPlans(db);
    const service = new MealPlansService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MealPlansService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedMealPlans(db, { status: "served" });
    const service = new MealPlansService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "meal_plans-1", {
          status: "served",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === NUTR_ERROR_CODES.MEAL_PLANS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedMealPlans(db, { status: "draft" });
    const service = new MealPlansService(db);

    const record = await service.update(CLUB, "user-1", "meal_plans-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.meal_plans.confirmed"),
    );
  });
});
