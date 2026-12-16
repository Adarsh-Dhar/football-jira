import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  CLUB_B,
  SKIP_REASON,
  createTestDatabase,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { BudgetLinesRepository } from "../../repositories/budget-lines.repository.ts";
import { BudgetsRepository } from "../../repositories/budgets.repository.ts";
import { ExpendituresRepository } from "../../repositories/expenditures.repository.ts";
import { ExpenseReportsRepository } from "../../repositories/expense-reports.repository.ts";
import { FinancialReportsRepository } from "../../repositories/financial-reports.repository.ts";
import { FineFundLedgerRepository } from "../../repositories/fine-fund-ledger.repository.ts";
import { InvoicesRepository } from "../../repositories/invoices.repository.ts";
import { PurchaseRequestsRepository } from "../../repositories/purchase-requests.repository.ts";
import { SuppliersRepository } from "../../repositories/suppliers.repository.ts";

/**
 * Repository round-trip tests for finance-budgets-club-expenditure: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("finance-budgets-club-expenditure repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("finance-budgets-club-expenditu-repos");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  it("BudgetLinesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BudgetLinesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      budgetId: '00000000-0000-4000-8000-bcff51d7d363',
      category: "smoke",
      plannedAmount: 1,
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("BudgetsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BudgetsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      name: "smoke",
      fiscalYear: "smoke",
      amount: 1,
      currency: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ExpendituresRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ExpendituresRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      category: "smoke",
      amount: 1,
      incurredOn: "2025-06-01",
      matchweekRef: "smoke",
      budgetId: '00000000-0000-4000-8000-bcff51d7d363',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ExpenseReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ExpenseReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      submitterId: '00000000-0000-4000-8000-21710502dc45',
      title: "smoke",
      total: 1,
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FinancialReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FinancialReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      periodStart: "2025-06-01",
      periodEnd: "2025-06-01",
      parameters: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FineFundLedgerRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FineFundLedgerRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      entryType: "smoke",
      amount: 1,
      description: "smoke",
      fineRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("InvoicesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new InvoicesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      supplierId: '00000000-0000-4000-8000-fc1f92ad2096',
      invoiceRef: "smoke",
      amount: 1,
      currency: "GBP",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("PurchaseRequestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new PurchaseRequestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      amount: 1,
      requesterId: '00000000-0000-4000-8000-83076023e73d',
      budgetId: '00000000-0000-4000-8000-bcff51d7d363',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SuppliersRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SuppliersRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      category: "smoke",
      contactName: "smoke",
      contactEmail: "smoke@example.com",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
