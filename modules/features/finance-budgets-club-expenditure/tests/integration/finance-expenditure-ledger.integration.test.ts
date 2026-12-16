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
import { ExpendituresRepository } from "../../repositories/expenditures.repository.ts";
import { ExpenseReportsRepository } from "../../repositories/expense-reports.repository.ts";
import { ExpenseReportsService } from "../../services/expense-reports.service.ts";
import { ReimbursementsService } from "../../services/reimbursements.service.ts";
import { HttpError } from "../../errors/app-error.ts";

/**
 * Real-PostgreSQL tests for the finance expenditure ledger:
 *
 *  - BudgetLinesRepository.spentTotalsByLine sums fin_expenditures
 *    per budget line and never leaks rows across clubs.
 *  - ExpenseReportsService.update and ReimbursementsService.record
 *    serialise on the report row lock, so a currency change or a
 *    total reduction can never race a recorded payment into an
 *    inconsistent state.
 *
 * Skips unless TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("finance expenditure ledger (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("finance-expenditure-ledger");
    app = createPgDatabase({
      url: t.appUrl,
      max: 6,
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

  it("spentTotalsByLine sums per line and isolates clubs", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const lines = new BudgetLinesRepository(db);
      const spend = new ExpendituresRepository(db);

      const budgetId = crypto.randomUUID();
      const lineA = await lines.create({
        clubId: CLUB_A,
        budgetId,
        category: "matchday",
        plannedAmount: 1000,
      });
      const lineB = await lines.create({
        clubId: CLUB_A,
        budgetId,
        category: "travel",
        plannedAmount: 500,
      });

      await spend.create({
        clubId: CLUB_A,
        category: "matchday",
        amount: 100.5,
        budgetLineId: lineA.id,
      });
      await spend.create({
        clubId: CLUB_A,
        category: "matchday",
        amount: 49.5,
        budgetLineId: lineA.id,
      });
      await spend.create({
        clubId: CLUB_A,
        category: "travel",
        amount: 25,
        budgetLineId: lineB.id,
      });
      // Unlinked expenditure must not appear in any line total.
      await spend.create({
        clubId: CLUB_A,
        category: "other",
        amount: 999,
      });

      const totals = await lines.spentTotalsByLine(CLUB_A, [
        lineA.id,
        lineB.id,
      ]);
      assert.equal(totals[lineA.id], 150);
      assert.equal(totals[lineB.id], 25);
      assert.equal(Object.keys(totals).length, 2);
    });

    // A second club's lines and spend are invisible: asking for
    // club B's totals under club A's context returns nothing, and
    // club B's own context only sees its own rows.
    const lineB = await as(CLUB_B, async () => {
      const db = await app.factory();
      const lines = new BudgetLinesRepository(db);
      const spend = new ExpendituresRepository(db);
      const line = await lines.create({
        clubId: CLUB_B,
        budgetId: crypto.randomUUID(),
        category: "scouting",
        plannedAmount: 200,
      });
      await spend.create({
        clubId: CLUB_B,
        category: "scouting",
        amount: 75,
        budgetLineId: line.id,
      });
      return line;
    });

    await as(CLUB_A, async () => {
      const db = await app.factory();
      const lines = new BudgetLinesRepository(db);
      const totals = await lines.spentTotalsByLine(CLUB_A, [lineB.id]);
      assert.deepEqual(totals, {});
    });

    await as(CLUB_B, async () => {
      const db = await app.factory();
      const lines = new BudgetLinesRepository(db);
      const totals = await lines.spentTotalsByLine(CLUB_B, [lineB.id]);
      assert.equal(totals[lineB.id], 75);
    });
  });

  it("rejects reducing the total below recorded reimbursements", async () => {
    await as(CLUB_A, async () => {
      const reports = new ExpenseReportsService(await app.factory());
      const reimbursements = new ReimbursementsService(await app.factory());

      const report = await reports.create(CLUB_A, undefined, {
        submitterId: crypto.randomUUID(),
        title: "Concurrency guard",
        total: 100,
        currency: "GBP",
      });
      await reports.update(CLUB_A, undefined, report.id, {
        status: "submitted",
      });
      await reports.approve(CLUB_A, undefined, report.id);

      await reimbursements.record(CLUB_A, undefined, report.id, {
        amount: 60,
        method: "bank_transfer",
      });

      await assert.rejects(
        () =>
          reports.update(CLUB_A, undefined, report.id, {
            currency: "EUR",
          }),
        (error: unknown) => error instanceof HttpError,
      );
      await assert.rejects(
        () =>
          reports.update(CLUB_A, undefined, report.id, {
            total: 50,
          }),
        (error: unknown) => error instanceof HttpError,
      );

      const repo = new ExpenseReportsRepository(await app.factory());
      const after = await repo.findById(CLUB_A, report.id);
      assert.equal(after?.currency, "GBP");
      assert.equal(Number(after?.total), 100);
    });
  });

  it("concurrent update and reimbursement stay consistent", async () => {
    // Run several rounds so both lock orderings are likely to occur.
    // Whichever transaction takes the report row lock first wins;
    // the loser must observe the committed state and either fail or
    // apply cleanly - never leave a currency/total mismatch.
    for (let round = 0; round < 3; round += 1) {
      await as(CLUB_A, async () => {
        const reports = new ExpenseReportsService(await app.factory());
        const reimbursements = new ReimbursementsService(
          await app.factory(),
        );

        const report = await reports.create(CLUB_A, undefined, {
          submitterId: crypto.randomUUID(),
          title: `Race round ${round}`,
          total: 200,
          currency: "GBP",
        });
        await reports.update(CLUB_A, undefined, report.id, {
          status: "submitted",
        });
        await reports.approve(CLUB_A, undefined, report.id);

        const [updateResult, recordResult] = await Promise.allSettled([
          // Try to change currency and shrink the total at the same
          // time a reimbursement is being recorded.
          reports.update(CLUB_A, undefined, report.id, {
            currency: "EUR",
            total: 150,
          }),
          reimbursements.record(CLUB_A, undefined, report.id, {
            amount: 80,
            method: "bank_transfer",
          }),
        ]);

        const repo = new ExpenseReportsRepository(await app.factory());
        const final = await repo.findById(CLUB_A, report.id);
        assert.ok(final, "report must still exist");

        const listed = await reimbursements.listForReport(
          CLUB_A,
          report.id,
          { page: 1, pageSize: 10 },
        );
        const paid = listed.expenseReport.amountReimbursed ?? 0;

        if (recordResult.status === "fulfilled") {
          // A reimbursement committed: every recorded payment must
          // be denominated in the report's final currency, and the
          // final total must cover what was paid.
          for (const r of listed.reimbursements.data) {
            assert.equal(r.currency, final.currency);
          }
          assert.ok(Number(final.total) >= paid - 0.000001);
          // If the update also won the race it ran first, so the
          // reimbursement adopted the new currency - consistent.
          // If it lost, it must have been rejected.
          if (updateResult.status === "rejected") {
            assert.ok(updateResult.reason instanceof HttpError);
          }
        } else {
          // The reimbursement itself must never fail here - the
          // report is approved, funded and denominated.
          assert.fail(
            `reimbursement unexpectedly rejected: ${String(recordResult.reason)}`,
          );
        }
      });
    }
  });
});
