import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ExpenseReportsService } from "../../services/expense-reports.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedExpenseReports(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "expense_reports-1",
    club_id: CLUB,
    submitter_id: null,
    title: null,
    total: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_expense_reports", [row]);
  return row;
}

describe("ExpenseReportsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ExpenseReportsService(db);

    const record = await service.create(CLUB, "user-1", {
      submitterId: "test-submitterId",
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.expense_reports.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db);
    const service = new ExpenseReportsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ExpenseReportsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, { status: "draft" });
    const service = new ExpenseReportsService(db);

    const record = await service.approve(CLUB, "user-1", "expense_reports-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.expense_reports.approved"),
    );
  });

  it("Reject returns the report to draft", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, { status: "submitted" });
    const service = new ExpenseReportsService(db);

    const record = await service.reject(CLUB, "user-1", "expense_reports-1");

    assert.equal(record.status, "draft");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.expense_reports.draft"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, { status: "reimbursed" });
    const service = new ExpenseReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "expense_reports-1", {
          status: "reimbursed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIN_ERROR_CODES.EXPENSE_REPORTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, { status: "draft" });
    const service = new ExpenseReportsService(db);

    const record = await service.update(CLUB, "user-1", "expense_reports-1", {
      status: "submitted",
    });

    assert.equal(record.status, "submitted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.expense_reports.submitted"),
    );
  });
});
