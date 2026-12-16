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
    currency: "GBP",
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
      currency: "GBP",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.currency, "GBP");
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

  it("rejects an invalid currency code on create", async () => {
    const db = new FakeSqlClient();
    const service = new ExpenseReportsService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          submitterId: "s-1",
          title: "Bad currency",
          currency: "gbp",
        }),
      (error: unknown) => error instanceof HttpError,
    );
    assert.equal(db.tables.fin_expense_reports.length, 0);
  });

  it("rejects submission when the report has no currency", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, { status: "draft", currency: null });
    const service = new ExpenseReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "expense_reports-1", {
          status: "submitted",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("allows assigning a currency to a draft report", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, { status: "draft", currency: null });
    const service = new ExpenseReportsService(db);

    const record = await service.update(CLUB, "user-1", "expense_reports-1", {
      currency: "EUR",
    });

    assert.equal(record.currency, "EUR");
  });

  it("prevents changing currency after reimbursements are recorded", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, { status: "approved", currency: "GBP" });
    db.seed("fin_expense_reimbursements", [
      {
        id: "reimb-1",
        club_id: CLUB,
        expense_report_id: "expense_reports-1",
        amount: 10,
        currency: "GBP",
        paid_on: "2026-02-02",
        method: "bank_transfer",
        reference: null,
        recorded_by: null,
        status: "recorded",
        created_at: "2026-02-02T00:00:00.000Z",
        updated_at: "2026-02-02T00:00:00.000Z",
      },
    ]);
    const service = new ExpenseReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "expense_reports-1", {
          currency: "EUR",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("locks the report row before checking reimbursements", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, { status: "approved", currency: "GBP", total: 100 });
    const service = new ExpenseReportsService(db);

    await service.update(CLUB, "user-1", "expense_reports-1", {
      title: "renamed",
    });

    const lockIndex = db.statements.findIndex(
      (s) =>
        s.text.includes("fin_expense_reports") &&
        /FOR UPDATE/i.test(s.text),
    );
    assert.notEqual(lockIndex, -1, "expected a SELECT ... FOR UPDATE");
    // Every reimbursement read must happen after the row lock so a
    // concurrent payment cannot slip between check and write.
    const reimbIndex = db.statements.findIndex((s) =>
      s.text.includes("fin_expense_reimbursements"),
    );
    if (reimbIndex !== -1) {
      assert.ok(reimbIndex > lockIndex);
    }
    // The update itself must run inside the same transaction.
    assert.ok(db.statements.some((s) => s.text === "BEGIN"));
    assert.ok(db.statements.some((s) => s.text === "COMMIT"));
  });

  it("rejects reducing the total below the reimbursed amount", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, {
      status: "approved",
      currency: "GBP",
      total: 100,
    });
    db.seed("fin_expense_reimbursements", [
      {
        id: "reimb-1",
        club_id: CLUB,
        expense_report_id: "expense_reports-1",
        amount: 60,
        currency: "GBP",
        paid_on: "2026-02-02",
        method: "bank_transfer",
        reference: null,
        recorded_by: null,
        status: "recorded",
        created_at: "2026-02-02T00:00:00.000Z",
        updated_at: "2026-02-02T00:00:00.000Z",
      },
    ]);
    const service = new ExpenseReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "expense_reports-1", {
          total: 50,
        }),
      (error: unknown) => error instanceof HttpError,
    );
    // The stored total is untouched.
    assert.equal(
      db.tables.fin_expense_reports[0]!.total,
      100,
    );
  });

  it("allows reducing the total to exactly the reimbursed amount", async () => {
    const db = new FakeSqlClient();
    seedExpenseReports(db, {
      status: "approved",
      currency: "GBP",
      total: 100,
    });
    db.seed("fin_expense_reimbursements", [
      {
        id: "reimb-1",
        club_id: CLUB,
        expense_report_id: "expense_reports-1",
        amount: 60,
        currency: "GBP",
        paid_on: "2026-02-02",
        method: "bank_transfer",
        reference: null,
        recorded_by: null,
        status: "recorded",
        created_at: "2026-02-02T00:00:00.000Z",
        updated_at: "2026-02-02T00:00:00.000Z",
      },
    ]);
    const service = new ExpenseReportsService(db);

    const record = await service.update(
      CLUB,
      "user-1",
      "expense_reports-1",
      { total: 60 },
    );

    assert.equal(record.total, 60);
  });

  it("rejects updates for unknown ids inside the transaction", async () => {
    const db = new FakeSqlClient();
    const service = new ExpenseReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "missing", { title: "x" }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
