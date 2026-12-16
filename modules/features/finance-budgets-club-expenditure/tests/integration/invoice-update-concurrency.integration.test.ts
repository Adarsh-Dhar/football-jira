import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  SKIP_REASON,
  createTestDatabase,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { InvoicesService } from "../../services/invoices.service.ts";
import { PaymentsService } from "../../services/payments.service.ts";

/**
 * Concurrency tests for the invoice payment ledger: invoice updates
 * and payment recording serialise on the same row lock, so an
 * amount can never be lowered below money already paid and a
 * payment can never exceed the outstanding balance. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("invoice update/payment concurrency (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const INVOICE = "dddddddd-0000-4000-8000-0000000000a1";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  before(async () => {
    t = await createTestDatabase("fin-invoice-concurrency");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await t.owner.query(
      `INSERT INTO fin_invoices (id, club_id, invoice_ref, amount, currency, status)
       VALUES ($1, $2, 'INV-CONC', 1000, 'GBP', 'approved')`,
      [INVOICE, CLUB_A],
    );
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  it("serialises an invoice amount update against a concurrent payment", async () => {
    // Shrinking the invoice to 400 while a 700 payment lands must
    // fail one side: either the payment exceeds the new outstanding
    // balance, or the update drops below the recorded payment.
    const results = await runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      const invoices = new InvoicesService(db);
      const payments = new PaymentsService(db);
      return Promise.allSettled([
        invoices.update(CLUB_A, ACTOR, INVOICE, { amount: 400 }),
        payments.record(CLUB_A, ACTOR, INVOICE, {
          amount: 700,
          method: "bank_transfer",
        }),
      ]);
    });

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);

    // Whatever committed, the ledger stays consistent: paid total
    // never exceeds the invoice amount.
    const check = await t.owner.query(
      `SELECT amount, amount_paid, status FROM fin_invoices WHERE id = $1`,
      [INVOICE],
    );
    const row = check.rows[0];
    assert.ok(Number(row.amount_paid) <= Number(row.amount));
    assert.equal(
      row.status === "paid" || row.status === "partially_paid"
        ? true
        : Number(row.amount_paid) === 0,
      true,
    );
  });

  it("freezes the invoice currency once a payment exists", async () => {
    const invoiceId = "dddddddd-0000-4000-8000-0000000000b1";
    await t.owner.query(
      `INSERT INTO fin_invoices (id, club_id, invoice_ref, amount, currency, status)
       VALUES ($1, $2, 'INV-CCY', 500, 'GBP', 'approved')`,
      [invoiceId, CLUB_A],
    );

    await runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      const payments = new PaymentsService(db);
      await payments.record(CLUB_A, ACTOR, invoiceId, {
        amount: 100,
        method: "bank_transfer",
      });
    });

    await runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      const invoices = new InvoicesService(db);
      await assert.rejects(
        invoices.update(CLUB_A, ACTOR, invoiceId, { currency: "EUR" }),
        /cannot change after payments/,
      );
    });
  });
});
