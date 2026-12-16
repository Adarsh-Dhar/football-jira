import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FinancialReportsService } from "../../services/financial-reports.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFinancialReports(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "financial_reports-1",
    club_id: CLUB,
    title: null,
    period_start: null,
    period_end: null,
    parameters: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_financial_reports", [row]);
  return row;
}

describe("FinancialReportsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new FinancialReportsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.financial_reports.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedFinancialReports(db);
    const service = new FinancialReportsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new FinancialReportsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedFinancialReports(db, { status: "generated" });
    const service = new FinancialReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "financial_reports-1", {
          status: "generated",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIN_ERROR_CODES.FINANCIAL_REPORTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedFinancialReports(db, { status: "requested" });
    const service = new FinancialReportsService(db);

    const record = await service.update(CLUB, "user-1", "financial_reports-1", {
      status: "generated",
    });

    assert.equal(record.status, "generated");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.financial_reports.generated"),
    );
  });

  it("generates report_data from live finance records and marks generated", async () => {
    const db = new FakeSqlClient();
    seedFinancialReports(db, {
      status: "requested",
      period_start: "2026-01-01",
      period_end: "2026-01-31",
    });

    // Stub the generator's aggregate queries (the fake does not
    // model GROUP BY/JOIN reporting SQL).
    db.stubSelect("SELECT b.department_id", [
      { department_id: "dept-1", allocated: "10000", spent: "4000" },
    ]);
    db.stubSelect("FROM fin_budgets b", [
      {
        id: "budget-1",
        name: "2026 Operating",
        fiscal_year: "2026",
        department_id: "dept-1",
        currency: "GBP",
        status: "active",
        amount: "10000",
        spent: "4000",
      },
    ]);
    db.stubSelect("FROM fin_budget_lines", [
      {
        id: "line-1",
        budget_id: "budget-1",
        category: "travel",
        planned: "5000",
        budget_name: "2026 Operating",
        spent: "2000",
      },
    ]);
    db.stubSelect("FROM fin_expenditures", [
      { category: "travel", entries: 3, total: "4000" },
    ]);
    db.stubSelect("FROM fin_purchase_requests", [
      { status: "approved", requests: 2, total: "1500" },
    ]);
    db.stubSelect("SUM(amount_paid)", [
      { count: 4, total: "9000", paid: "6000", outstanding: "3000" },
    ]);
    db.stubSelect("FROM fin_invoices i", [
      { supplier: "Kit Co", invoices: 2, total: "5000", outstanding: "2000" },
    ]);
    db.stubSelect("FROM fin_invoices", [
      { status: "paid", count: 2, total: "4000", outstanding: "0" },
      { status: "unpaid", count: 2, total: "5000", outstanding: "3000" },
    ]);
    db.stubSelect("FROM fin_expense_reports", [
      { status: "reimbursed", reports: 1, total: "800" },
      { status: "approved", reports: 1, total: "500" },
    ]);
    db.stubSelect("FROM fin_suppliers s", [
      { id: "sup-1", name: "Kit Co", category: "kit", invoices: 2, total: "5000" },
    ]);
    db.stubSelect("FROM fin_payments", [{ count: 3, total: "6000" }]);
    db.stubSelect("FROM fin_expense_reimbursements", [
      { count: 1, total: "800" },
    ]);

    const service = new FinancialReportsService(db);
    const record = await service.generate(CLUB, "user-1", "financial_reports-1");

    assert.equal(record.status, "generated");
    assert.ok(record.generatedAt);

    const data = JSON.parse(String(record.reportData)) as {
      summary: Record<string, number>;
      budgets: unknown[];
      invoices: { byStatus: unknown[] };
    };
    assert.equal(data.summary.budgetAllocated, 10000);
    assert.equal(data.summary.budgetExpenditure, 4000);
    assert.equal(data.summary.remainingBudget, 6000);
    assert.equal(data.summary.purchaseCommitments, 1500);
    assert.equal(data.summary.invoicesTotal, 9000);
    assert.equal(data.summary.invoicesPaid, 6000);
    assert.equal(data.summary.invoicesUnpaid, 3000);
    assert.equal(data.summary.expenseReportsTotal, 1300);
    assert.equal(data.summary.expenseReportsReimbursed, 800);
    assert.equal(data.summary.paymentsRecorded, 6000);
    assert.equal(data.summary.reimbursementsPaid, 800);
    assert.equal(data.budgets.length, 1);
    assert.equal(data.invoices.byStatus.length, 2);

    const stored = db.tables.fin_financial_reports[0]!;
    assert.equal(stored.status, "generated");
    assert.ok(stored.report_data);
    assert.ok(stored.generated_at);

    assert.ok(
      db.outboxEvents().some(
        (e) => e.event_type === "fin.financial_reports.generated",
      ),
    );
  });
});
