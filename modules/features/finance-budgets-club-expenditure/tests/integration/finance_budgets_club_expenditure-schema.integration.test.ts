import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for finance-budgets-club-expenditure: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("finance-budgets-club-expenditure schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("finance-budgets-club-expenditu");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "fin_budgets",
      "fin_budget_lines",
      "fin_expenditures",
      "fin_purchase_requests",
      "fin_suppliers",
      "fin_invoices",
      "fin_expense_reports",
      "fin_fine_fund_ledger",
      "fin_financial_reports",
    ];
    for (const table of tables) {
      const result = await t.owner.query(
        "SELECT to_regclass($1) AS reg",
        [`public.${table}`],
      );
      assert.ok(
        result.rows[0].reg,
        `${table} was not created by migrations`,
      );
    }
  });

  it("accepts a minimal row in every domain table", async () => {
    // FK triggers off so rows can be inserted in any order; the
    // point is to prove columns, defaults and CHECK constraints
    // accept real writes.
    await t.owner.query("BEGIN");
    await t.owner.query(
      "SET LOCAL session_replication_role = replica",
    );
    const rows: Array<[string, string, string]> = [
    ["fin_budgets", `club_id, name, fiscal_year, amount`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke', 1`],
    ["fin_budget_lines", `club_id, budget_id, category, planned_amount`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 1`],
    ["fin_expenditures", `club_id, category, amount`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 1`],
    ["fin_purchase_requests", `club_id, title, amount`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 1`],
    ["fin_suppliers", `club_id, name`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["fin_invoices", `club_id, invoice_ref, amount, currency`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 1, 'GBP'`],
    ["fin_expense_reports", `club_id, submitter_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["fin_fine_fund_ledger", `club_id, entry_type, amount`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 1`],
    ["fin_financial_reports", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ];
    for (const [table, cols, vals] of rows) {
      await t.owner.query(
        `INSERT INTO ${table} (${cols}) VALUES (${vals})`,
      );
    }
    await t.owner.query("COMMIT");

    for (const [table] of rows) {
      const result = await t.owner.query(
        `SELECT COUNT(*)::int AS n FROM ${table}`,
      );
      assert.ok(result.rows[0].n >= 1, `${table} read-back failed`);
    }
  });

  it("enforces the expense-report currency check constraint", async () => {
    await assert.rejects(
      t.owner.query(
        `INSERT INTO fin_expense_reports (club_id, submitter_id, title, currency)
         VALUES ('00000000-0000-4000-8000-000000000001'::uuid,
                 '00000000-0000-4000-8000-000000000001'::uuid,
                 'bad currency', 'gbp')`,
      ),
      /fin_expense_reports_currency_check/,
    );

    const ok = await t.owner.query(
      `INSERT INTO fin_expense_reports (club_id, submitter_id, title, currency)
       VALUES ('00000000-0000-4000-8000-000000000001'::uuid,
               '00000000-0000-4000-8000-000000000001'::uuid,
               'good currency', 'GBP')
       RETURNING currency`,
    );
    assert.equal(ok.rows[0].currency, "GBP");
  });

  it("enforces invoice currency NOT NULL and format", async () => {
    await assert.rejects(
      t.owner.query(
        `INSERT INTO fin_invoices (club_id, invoice_ref, amount)
         VALUES ('00000000-0000-4000-8000-000000000001'::uuid, 'no-ccy', 1)`,
      ),
      /null value|not-null/i,
    );
    await assert.rejects(
      t.owner.query(
        `INSERT INTO fin_invoices (club_id, invoice_ref, amount, currency)
         VALUES ('00000000-0000-4000-8000-000000000001'::uuid, 'bad-ccy', 1, 'gbp')`,
      ),
      /fin_invoices_currency_check/,
    );
  });

  it("exposes budget_line_id on fin_expenditures", async () => {
    const result = await t.owner.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'fin_expenditures' AND column_name = 'budget_line_id'`,
    );
    assert.equal(result.rows.length, 1);
  });
});
