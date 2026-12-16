import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { BudgetLinesService } from "../../services/budget-lines.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedBudgetLines(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "budget_lines-1",
    club_id: CLUB,
    budget_id: null,
    category: null,
    planned_amount: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_budget_lines", [row]);
  return row;
}

describe("BudgetLinesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new BudgetLinesService(db);

    const record = await service.create(CLUB, "user-1", {
      budgetId: "test-budgetId",
      category: "test-category",
      plannedAmount: 1,
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.budget_lines.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedBudgetLines(db);
    const service = new BudgetLinesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new BudgetLinesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  function seedExpenditure(
    db: FakeSqlClient,
    overrides: Record<string, unknown> = {},
  ) {
    const row = {
      id: `expenditures-${db.tables.fin_expenditures.length + 1}`,
      club_id: CLUB,
      category: "Travel",
      amount: 0,
      incurred_on: null,
      matchweek_ref: null,
      budget_id: null,
      budget_line_id: null,
      created_at: "2026-02-01T00:00:00.000Z",
      updated_at: "2026-02-01T00:00:00.000Z",
      ...overrides,
    };
    db.seed("fin_expenditures", [row]);
    return row;
  }

  it("reports spentAmount from linked expenditures", async () => {
    const db = new FakeSqlClient();
    seedBudgetLines(db, { id: "line-a", budget_id: "budget-1" });
    seedBudgetLines(db, { id: "line-b", budget_id: "budget-1" });
    seedExpenditure(db, { amount: 100, budget_line_id: "line-a" });
    seedExpenditure(db, { amount: 50, budget_line_id: "line-a" });
    seedExpenditure(db, { amount: 200, budget_line_id: null, budget_id: "budget-1" });
    const service = new BudgetLinesService(db);

    const result = await service.list(CLUB, {});

    const lineA = result.data.find((l) => l.id === "line-a");
    const lineB = result.data.find((l) => l.id === "line-b");
    assert.equal(lineA!.spentAmount, 150);
    assert.equal(lineB!.spentAmount, 0);
  });

  it("returns spentAmount 0 for a line with no expenditure", async () => {
    const db = new FakeSqlClient();
    seedBudgetLines(db);
    const service = new BudgetLinesService(db);

    const record = await service.get(CLUB, "budget_lines-1");

    assert.equal(record.spentAmount, 0);
  });

  it("excludes expenditures from other clubs", async () => {
    const db = new FakeSqlClient();
    seedBudgetLines(db, { id: "line-a" });
    seedExpenditure(db, {
      amount: 999,
      budget_line_id: "line-a",
      club_id: "club-2",
    });
    const service = new BudgetLinesService(db);

    const record = await service.get(CLUB, "line-a");

    assert.equal(record.spentAmount, 0);
  });
});
