import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { InvoicesService } from "../../services/invoices.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedInvoices(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "invoices-1",
    club_id: CLUB,
    supplier_id: null,
    invoice_ref: null,
    amount: null,
    due_on: null,
    status: "received",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_invoices", [row]);
  return row;
}

describe("InvoicesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new InvoicesService(db);

    const record = await service.create(CLUB, "user-1", {
      invoiceRef: "test-invoiceRef",
      amount: 1,
      currency: "GBP",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "received");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.invoices.created");
  });

  it("rejects creation without a currency", async () => {
    const db = new FakeSqlClient();
    const service = new InvoicesService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          invoiceRef: "no-currency",
          amount: 1,
          currency: "",
        }),
      /currency is required/i,
    );
  });

  it("rejects an invalid currency code on create", async () => {
    const db = new FakeSqlClient();
    const service = new InvoicesService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          invoiceRef: "bad-currency",
          amount: 1,
          currency: "gbp",
        }),
      /currency is required/i,
    );
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedInvoices(db);
    const service = new InvoicesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new InvoicesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedInvoices(db, { status: "received" });
    const service = new InvoicesService(db);

    const record = await service.approve(CLUB, "user-1", "invoices-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.invoices.approved"),
    );
  });

  it("Reject marks the invoice disputed", async () => {
    const db = new FakeSqlClient();
    seedInvoices(db, { status: "received" });
    const service = new InvoicesService(db);

    const record = await service.reject(CLUB, "user-1", "invoices-1");

    assert.equal(record.status, "disputed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.invoices.disputed"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedInvoices(db, { status: "disputed" });
    const service = new InvoicesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "invoices-1", {
          status: "disputed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIN_ERROR_CODES.INVOICES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedInvoices(db, { status: "received" });
    const service = new InvoicesService(db);

    const record = await service.update(CLUB, "user-1", "invoices-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.invoices.approved"),
    );
  });
});
