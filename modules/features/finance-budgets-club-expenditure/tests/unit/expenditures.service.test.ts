import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ExpendituresService } from "../../services/expenditures.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedExpenditures(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "expenditures-1",
    club_id: CLUB,
    category: null,
    amount: null,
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

describe("ExpendituresService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ExpendituresService(db);

    const record = await service.create(CLUB, "user-1", {
      category: "test-category",
      amount: 1,
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.expenditures.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedExpenditures(db);
    const service = new ExpendituresService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ExpendituresService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  function seedBudgetLine(
    db: FakeSqlClient,
    overrides: Record<string, unknown> = {},
  ) {
    const row = {
      id: "budget_lines-1",
      club_id: CLUB,
      budget_id: "budget-1",
      category: "Travel",
      planned_amount: 1000,
      created_at: "2026-02-01T00:00:00.000Z",
      updated_at: "2026-02-01T00:00:00.000Z",
      ...overrides,
    };
    db.seed("fin_budget_lines", [row]);
    return row;
  }

  it("links an expenditure to a budget line and inherits its budget", async () => {
    const db = new FakeSqlClient();
    seedBudgetLine(db);
    const service = new ExpendituresService(db);

    const record = await service.create(CLUB, "user-1", {
      category: "Coach travel",
      amount: 120,
      budgetLineId: "budget_lines-1",
    });

    assert.equal(record.budgetLineId, "budget_lines-1");
    assert.equal(record.budgetId, "budget-1");
  });

  it("rejects a budget line belonging to another club", async () => {
    const db = new FakeSqlClient();
    seedBudgetLine(db, { club_id: "club-2" });
    const service = new ExpendituresService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          category: "Coach travel",
          amount: 120,
          budgetLineId: "budget_lines-1",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("rejects a budget line that belongs to a different budget", async () => {
    const db = new FakeSqlClient();
    seedBudgetLine(db, { budget_id: "budget-1" });
    const service = new ExpendituresService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          category: "Coach travel",
          amount: 120,
          budgetId: "budget-2",
          budgetLineId: "budget_lines-1",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("rejects moving an expenditure to a budget without its line", async () => {
    const db = new FakeSqlClient();
    seedBudgetLine(db, { budget_id: "budget-1" });
    seedExpenditures(db, {
      budget_id: "budget-1",
      budget_line_id: "budget_lines-1",
    });
    const service = new ExpendituresService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "expenditures-1", {
          budgetId: "budget-2",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("clears the budget-line association when set to null", async () => {
    const db = new FakeSqlClient();
    seedBudgetLine(db, { budget_id: "budget-1" });
    seedExpenditures(db, {
      budget_id: "budget-1",
      budget_line_id: "budget_lines-1",
    });
    const service = new ExpendituresService(db);

    const record = await service.update(CLUB, "user-1", "expenditures-1", {
      budgetLineId: null,
    });

    assert.equal(record.budgetLineId, undefined);
    assert.equal(record.budgetId, "budget-1");
  });
});
