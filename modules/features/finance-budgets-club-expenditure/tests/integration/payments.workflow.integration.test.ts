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
import { PaymentsService } from "../../services/payments.service.ts";

/**
 * Payment-ledger workflow tests against real Postgres: partial and
 * full payments, overpayment rejection, unpaid-invoice rejection,
 * payment history with outstanding balance, audit rows and club
 * isolation. Skips unless TEST_ADMIN_DATABASE_URL and DATABASE_URL
 * are set.
 */
describe("finance payments workflow (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const INVOICE_A = "cccccccc-0000-4000-8000-0000000000a1";
  const INVOICE_B = "cccccccc-0000-4000-8000-0000000000b1";

  async function seedInvoice(
    id: string,
    clubId: string,
    amount: number,
    status: string,
    currency = "GBP",
  ) {
    await t.owner.query(
      `INSERT INTO fin_invoices (id, club_id, invoice_ref, amount, currency, status)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, clubId, `INV-${id.slice(-4)}`, amount, currency, status],
    );
  }

  before(async () => {
    t = await createTestDatabase("fin-payments-workflow");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await seedInvoice(INVOICE_A, CLUB_A, 1000, "approved");
    await seedInvoice(INVOICE_B, CLUB_B, 500, "approved");
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  /** Run fn with a PaymentsService inside the club's RLS context. */
  const withClub = <T>(
    clubId: string,
    fn: (svc: PaymentsService) => Promise<T>,
  ) =>
    runWithClubContext(clubId, async () => {
      const db = await app.factory();
      return fn(new PaymentsService(db));
    });

  const asA = <T>(fn: (svc: PaymentsService) => Promise<T>) =>
    withClub(CLUB_A, fn);

  it("records a partial payment and derives partially_paid", async () => {
    const result = await asA((svc) =>
      svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000001", INVOICE_A, {
      amount: 400,
      method: "bank_transfer",
      reference: "TRX-1",
    }));

    assert.equal(result.invoice.status, "partially_paid");
    assert.equal(result.invoice.amountPaid, 400);
    assert.equal(result.invoice.outstandingAmount, 600);
    assert.equal(result.payment.amount, 400);

    const check = await t.owner.query(
      `SELECT status, amount_paid FROM fin_invoices WHERE id = $1`,
      [INVOICE_A],
    );
    assert.equal(check.rows[0].status, "partially_paid");
    assert.equal(Number(check.rows[0].amount_paid), 400);
  });

  it("completes the invoice on a second payment and blocks overpayment", async () => {
    const result = await asA((svc) =>
      svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000001", INVOICE_A, {
      amount: 600,
      method: "card",
    }));
    assert.equal(result.invoice.status, "paid");
    assert.equal(result.invoice.outstandingAmount, 0);

    await assert.rejects(
      asA((svc) =>
        svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000001", INVOICE_A, {
          amount: 1,
          method: "cash",
        })),
      /cannot receive payments|exceeds the outstanding/,
    );
  });

  it("rejects payments on unpaid invoices", async () => {
    await t.owner.query(
      `INSERT INTO fin_invoices (id, club_id, invoice_ref, amount, currency, status)
       VALUES ('cccccccc-0000-4000-8000-0000000000c1', $1, 'INV-UNPAID', 100, 'GBP', 'received')`,
      [CLUB_A],
    );
    await assert.rejects(
      asA((svc) =>
        svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000001", "cccccccc-0000-4000-8000-0000000000c1", {
          amount: 50,
          method: "cash",
        })),
      /cannot receive payments/,
    );
  });

  it("returns payment history with live balance", async () => {
    const view = await asA((svc) => svc.listForInvoice(CLUB_A, INVOICE_A, {}));
    assert.equal(view.payments.data.length, 2);
    assert.equal(view.invoice.paymentStatus, "fully_paid");
    assert.equal(view.invoice.outstandingAmount, 0);
  });

  it("writes an audit record for every payment", async () => {
    const audit = await t.owner.query(
      `SELECT action, resource_type, metadata FROM fin_audit_logs
       WHERE resource_type = 'payments' AND club_id = $1`,
      [CLUB_A],
    );
    assert.ok(audit.rows.length >= 2);
    assert.equal(audit.rows[0].action, "payments.record");
  });

  it("serialises concurrent payments so they cannot exceed the balance", async () => {
    const invoiceId = "cccccccc-0000-4000-8000-0000000000d1";
    await seedInvoice(invoiceId, CLUB_A, 1000, "approved");

    // Two simultaneous payments of 700 against a 1000 invoice: the
    // row lock must force the second transaction to re-read the
    // committed balance and reject the overpayment.
    const results = await Promise.allSettled([
      asA((svc) =>
        svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000001", invoiceId, {
          amount: 700,
          method: "bank_transfer",
        })),
      asA((svc) =>
        svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000002", invoiceId, {
          amount: 700,
          method: "bank_transfer",
        })),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.match(
      String((rejected[0] as PromiseRejectedResult).reason),
      /exceeds the outstanding/,
    );

    const check = await t.owner.query(
      `SELECT status, amount_paid FROM fin_invoices WHERE id = $1`,
      [invoiceId],
    );
    assert.equal(Number(check.rows[0].amount_paid), 700);
    assert.equal(check.rows[0].status, "partially_paid");
  });

  it("inherits the invoice currency on every payment", async () => {
    const invoiceId = "cccccccc-0000-4000-8000-0000000000e1";
    await seedInvoice(invoiceId, CLUB_A, 300, "approved", "EUR");

    const result = await asA((svc) =>
      svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000001", invoiceId, {
        amount: 100,
        method: "bank_transfer",
      }),
    );
    assert.equal(result.payment.currency, "EUR");

    const second = await asA((svc) =>
      svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000001", invoiceId, {
        amount: 100,
        method: "bank_transfer",
        currency: "EUR",
      }),
    );
    assert.equal(second.payment.currency, "EUR");
  });

  it("rejects a payment whose currency differs from the invoice", async () => {
    const invoiceId = "cccccccc-0000-4000-8000-0000000000e2";
    await seedInvoice(invoiceId, CLUB_A, 300, "approved", "GBP");

    await assert.rejects(
      asA((svc) =>
        svc.record(CLUB_A, "ffffffff-0000-4000-8000-000000000001", invoiceId, {
          amount: 100,
          method: "bank_transfer",
          currency: "USD",
        })),
      /does not match invoice currency/,
    );
  });

  it("enforces payment currency at the database level", async () => {
    // fin_payments.currency is NOT NULL with a three-letter check,
    // and a composite foreign key ties (club_id, invoice_id,
    // currency) to the invoice - Postgres itself rejects payments
    // that are missing a currency or denominated differently from
    // their invoice (INVOICE_A is GBP).
    await assert.rejects(
      t.owner.query(
        `INSERT INTO fin_payments
           (club_id, invoice_id, amount, currency, paid_on, method)
         VALUES ($1, $2, 10, 'USD', '2026-01-01', 'cash')`,
        [CLUB_A, INVOICE_A],
      ),
    );
    await assert.rejects(
      t.owner.query(
        `INSERT INTO fin_payments
           (club_id, invoice_id, amount, paid_on, method)
         VALUES ($1, $2, 10, '2026-01-01', 'cash')`,
        [CLUB_A, INVOICE_A],
      ),
    );
    await assert.rejects(
      t.owner.query(
        `INSERT INTO fin_payments
           (club_id, invoice_id, amount, currency, paid_on, method)
         VALUES ($1, $2, 10, 'gbp', '2026-01-01', 'cash')`,
        [CLUB_A, INVOICE_A],
      ),
    );
  });

  it("enforces club isolation on payments", async () => {
    await runWithClubContext(CLUB_B, async () => {
      const db = await app.factory();
      const svcB = new PaymentsService(db);
      // CLUB_B cannot see or pay CLUB_A's invoice.
      await assert.rejects(
        svcB.record(CLUB_B, "ffffffff-0000-4000-8000-000000000002", INVOICE_A, {
          amount: 10,
          method: "cash",
        }),
      );
      // And CLUB_A's view of its own invoice is unaffected.
      const view = await asA((svc) => svc.listForInvoice(CLUB_A, INVOICE_A, {}));
      assert.equal(view.invoice.paymentStatus, "fully_paid");
    });
  });
});
