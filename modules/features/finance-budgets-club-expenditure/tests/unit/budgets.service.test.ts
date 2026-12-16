import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { BudgetsService } from "../../services/budgets.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedBudgets(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "budgets-1",
    club_id: CLUB,
    department_id: null,
    name: null,
    fiscal_year: null,
    amount: null,
    currency: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_budgets", [row]);
  return row;
}

describe("BudgetsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new BudgetsService(db);

    const record = await service.create(CLUB, "user-1", {
      name: "test-name",
      fiscalYear: "test-fiscalYear",
      amount: 1,
      currency: "GBP",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.budgets.created");
  });

  it("rejects creation without a currency", async () => {
    const db = new FakeSqlClient();
    const service = new BudgetsService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          name: "no-currency",
          fiscalYear: "2026",
          amount: 1,
          currency: "",
        }),
      /currency is required/i,
    );
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedBudgets(db);
    const service = new BudgetsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new BudgetsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedBudgets(db, { status: "draft" });
    const service = new BudgetsService(db);

    const record = await service.approve(CLUB, "user-1", "budgets-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.budgets.approved"),
    );
  });

  it("Reject returns the budget to draft", async () => {
    const db = new FakeSqlClient();
    seedBudgets(db, { status: "approved" });
    const service = new BudgetsService(db);

    const record = await service.reject(CLUB, "user-1", "budgets-1");

    assert.equal(record.status, "draft");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.budgets.draft"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedBudgets(db, { status: "closed" });
    const service = new BudgetsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "budgets-1", {
          status: "draft",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIN_ERROR_CODES.BUDGETS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedBudgets(db, { status: "draft" });
    const service = new BudgetsService(db);

    const record = await service.update(CLUB, "user-1", "budgets-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.budgets.approved"),
    );
  });
});
