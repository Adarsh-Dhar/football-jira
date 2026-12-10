import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { BudgetPlansService } from "../../services/budget-plans.service.ts";
import { SEASON_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedBudgetPlans(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "budget_plans-1",
    club_id: CLUB,
    title: null,
    season_id: null,
    department_id: null,
    amount: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("season_budget_plans", [row]);
  return row;
}

describe("BudgetPlansService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new BudgetPlansService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "season.budget_plans.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedBudgetPlans(db);
    const service = new BudgetPlansService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new BudgetPlansService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedBudgetPlans(db, { status: "draft" });
    const service = new BudgetPlansService(db);

    const record = await service.approve(CLUB, "user-1", "budget_plans-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "season.budget_plans.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedBudgetPlans(db, { status: "approved" });
    const service = new BudgetPlansService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "budget_plans-1", {
          status: "approved",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEASON_ERROR_CODES.BUDGET_PLANS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedBudgetPlans(db, { status: "draft" });
    const service = new BudgetPlansService(db);

    const record = await service.update(CLUB, "user-1", "budget_plans-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "season.budget_plans.approved"),
    );
  });
});
