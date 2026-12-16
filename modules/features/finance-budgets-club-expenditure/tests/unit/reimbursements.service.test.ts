import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ReimbursementsService } from "../../services/reimbursements.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedExpenseReport(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "expense_reports-1",
    club_id: CLUB,
    submitter_id: null,
    title: "Match travel",
    total: 100,
    currency: "GBP",
    status: "approved",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_expense_reports", [row]);
  return row;
}

const INPUT = { amount: 40, method: "bank_transfer", currency: "GBP" };

describe("ReimbursementsService", () => {
  it("records a partial reimbursement and keeps the report approved", async () => {
    const db = new FakeSqlClient();
    seedExpenseReport(db);
    const service = new ReimbursementsService(db);

    const result = await service.record(CLUB, "user-1", "expense_reports-1", INPUT);

    assert.equal(result.reimbursement.amount, 40);
    assert.equal(result.reimbursement.method, "bank_transfer");
    assert.equal(result.reimbursement.status, "recorded");
    assert.equal(result.expenseReport.status, "approved");
    assert.equal(result.expenseReport.amountReimbursed, 40);
    assert.equal(result.expenseReport.outstandingAmount, 60);

    const events = db.outboxEvents();
    assert.ok(
      events.some((e) => e.event_type === "fin.expense_reimbursements.recorded"),
    );
    assert.ok(
      db.statements.some((s) => s.text.includes("fin_audit_logs")),
      "reimbursement must be audited",
    );
  });

  it("marks the report reimbursed only when the balance reaches zero", async () => {
    const db = new FakeSqlClient();
    seedExpenseReport(db);
    const service = new ReimbursementsService(db);

    await service.record(CLUB, "user-1", "expense_reports-1", INPUT);
    const second = await service.record(CLUB, "user-1", "expense_reports-1", {
      amount: 60,
      method: "bank_transfer",
    });

    assert.equal(second.expenseReport.status, "reimbursed");
    assert.equal(second.expenseReport.amountReimbursed, 100);
    assert.equal(second.expenseReport.outstandingAmount, 0);

    const report = db.tables.fin_expense_reports[0]!;
    assert.equal(report.status, "reimbursed");
    assert.equal(db.tables.fin_expense_reimbursements.length, 2);

    const events = db.outboxEvents();
    assert.ok(
      events.some((e) => e.event_type === "fin.expense_reports.reimbursed"),
    );
  });

  it("rejects a reimbursement larger than the outstanding balance", async () => {
    const db = new FakeSqlClient();
    seedExpenseReport(db);
    const service = new ReimbursementsService(db);

    await service.record(CLUB, "user-1", "expense_reports-1", INPUT);

    await assert.rejects(
      () =>
        service.record(CLUB, "user-1", "expense_reports-1", {
          amount: 70,
          method: "bank_transfer",
        }),
      (error: unknown) => error instanceof HttpError,
    );
    assert.equal(db.tables.fin_expense_reimbursements.length, 1);
  });

  it("rejects reimbursement of a non-approved report", async () => {
    const db = new FakeSqlClient();
    seedExpenseReport(db, { status: "draft" });
    const service = new ReimbursementsService(db);

    await assert.rejects(
      () => service.record(CLUB, "user-1", "expense_reports-1", INPUT),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("lists reimbursement history with live outstanding balance", async () => {
    const db = new FakeSqlClient();
    seedExpenseReport(db);
    const service = new ReimbursementsService(db);

    await service.record(CLUB, "user-1", "expense_reports-1", INPUT);

    const result = await service.listForReport(CLUB, "expense_reports-1", {});

    assert.equal(result.reimbursements.data.length, 1);
    assert.equal(result.expenseReport.amountReimbursed, 40);
    assert.equal(result.expenseReport.outstandingAmount, 60);
    assert.equal(result.expenseReport.reimbursementStatus, "partially_reimbursed");
    // The recorded reimbursement always carries the report currency.
    assert.equal(result.reimbursements.data[0]!.currency, "GBP");
  });

  it("rejects a reimbursement in a different currency", async () => {
    const db = new FakeSqlClient();
    seedExpenseReport(db);
    const service = new ReimbursementsService(db);

    await assert.rejects(
      () =>
        service.record(CLUB, "user-1", "expense_reports-1", {
          amount: 40,
          method: "bank_transfer",
          currency: "EUR",
        }),
      (error: unknown) => error instanceof HttpError,
    );
    assert.equal(db.tables.fin_expense_reimbursements.length, 0);
  });

  it("rejects reimbursement when the report has no currency", async () => {
    const db = new FakeSqlClient();
    seedExpenseReport(db, { currency: null });
    const service = new ReimbursementsService(db);

    await assert.rejects(
      () => service.record(CLUB, "user-1", "expense_reports-1", INPUT),
      (error: unknown) => error instanceof HttpError,
    );
    assert.equal(db.tables.fin_expense_reimbursements.length, 0);
  });
});
