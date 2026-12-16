import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { PaymentsService } from "../../services/payments.service.ts";

const CLUB = "club-1";
const ACTOR = "user-1";
const INVOICE = "invoices-1";

function seedInvoice(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: INVOICE,
    club_id: CLUB,
    supplier_id: null,
    invoice_ref: "INV-1",
    amount: 1000,
    amount_paid: 0,
    currency: "GBP",
    due_on: null,
    status: "approved",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_invoices", [row]);
  return row;
}

describe("PaymentsService", () => {
  it("inherits the invoice currency on the recorded payment", async () => {
    const db = new FakeSqlClient();
    seedInvoice(db);
    const service = new PaymentsService(db);

    const result = await service.record(CLUB, ACTOR, INVOICE, {
      amount: 400,
      method: "bank_transfer",
    });

    assert.equal(result.payment.currency, "GBP");
    assert.equal(result.invoice.status, "partially_paid");
    assert.equal(result.invoice.amountPaid, 400);
    assert.equal(result.invoice.outstandingAmount, 600);
  });

  it("rejects a payment when the invoice has no currency", async () => {
    const db = new FakeSqlClient();
    seedInvoice(db, { currency: null });
    const service = new PaymentsService(db);

    await assert.rejects(
      () =>
        service.record(CLUB, ACTOR, INVOICE, {
          amount: 100,
          method: "cash",
        }),
      /no currency assigned/,
    );
  });

  it("rejects a supplied currency that differs from the invoice", async () => {
    const db = new FakeSqlClient();
    seedInvoice(db);
    const service = new PaymentsService(db);

    await assert.rejects(
      () =>
        service.record(CLUB, ACTOR, INVOICE, {
          amount: 100,
          currency: "USD",
          method: "cash",
        }),
      /does not match invoice currency/,
    );
  });

  it("refuses to add payments to a mixed-currency ledger", async () => {
    const db = new FakeSqlClient();
    seedInvoice(db);
    db.seed("fin_payments", [
      {
        id: "pay-legacy",
        club_id: CLUB,
        invoice_id: INVOICE,
        amount: 100,
        currency: "USD",
        status: "recorded",
        paid_on: "2026-01-15",
        method: "cash",
        created_at: "2026-01-15T00:00:00.000Z",
        updated_at: "2026-01-15T00:00:00.000Z",
      },
    ]);
    const service = new PaymentsService(db);

    await assert.rejects(
      () =>
        service.record(CLUB, ACTOR, INVOICE, {
          amount: 100,
          method: "bank_transfer",
        }),
      /reconcile them before recording more payments/,
    );
  });
});
