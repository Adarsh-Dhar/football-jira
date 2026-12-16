import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { PurchaseRequestsService } from "../../services/purchase-requests.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedPurchaseRequests(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "purchase_requests-1",
    club_id: CLUB,
    title: null,
    amount: null,
    requester_id: null,
    budget_id: null,
    status: "submitted",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_purchase_requests", [row]);
  return row;
}

describe("PurchaseRequestsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new PurchaseRequestsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      amount: 1,
      currency: "GBP",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "submitted");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.purchase_requests.created");
  });

  it("rejects an unlinked request without a currency", async () => {
    const db = new FakeSqlClient();
    const service = new PurchaseRequestsService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          title: "no-currency",
          amount: 1,
        }),
      /explicit currency or a linked budget/i,
    );
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedPurchaseRequests(db);
    const service = new PurchaseRequestsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new PurchaseRequestsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedPurchaseRequests(db, { status: "submitted" });
    const service = new PurchaseRequestsService(db);

    const record = await service.approve(CLUB, "user-1", "purchase_requests-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.purchase_requests.approved"),
    );
  });

  it("Reject emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedPurchaseRequests(db, { status: "submitted" });
    const service = new PurchaseRequestsService(db);

    const record = await service.reject(CLUB, "user-1", "purchase_requests-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.purchase_requests.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedPurchaseRequests(db, { status: "rejected" });
    const service = new PurchaseRequestsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "purchase_requests-1", {
          status: "submitted",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIN_ERROR_CODES.PURCHASE_REQUESTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedPurchaseRequests(db, { status: "submitted" });
    const service = new PurchaseRequestsService(db);

    const record = await service.update(CLUB, "user-1", "purchase_requests-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.purchase_requests.approved"),
    );
  });
});
