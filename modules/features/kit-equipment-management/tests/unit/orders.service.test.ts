import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { OrdersService } from "../../services/orders.service.ts";
import { KIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedOrders(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "orders-1",
    club_id: CLUB,
    supplier: null,
    description: null,
    ordered_on: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("kit_orders", [row]);
  return row;
}

describe("OrdersService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new OrdersService(db);

    const record = await service.create(CLUB, "user-1", {
      supplier: "test-supplier",
      description: "test-description",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "kit.orders.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedOrders(db);
    const service = new OrdersService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new OrdersService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a requested event", async () => {
    const db = new FakeSqlClient();
    seedOrders(db, { status: "ordered" });
    const service = new OrdersService(db);

    const record = await service.approve(CLUB, "user-1", "orders-1");

    assert.equal(record.status, "requested");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "kit.orders.requested"),
    );
  });

  it("Reject emits a requested event", async () => {
    const db = new FakeSqlClient();
    seedOrders(db, { status: "ordered" });
    const service = new OrdersService(db);

    const record = await service.reject(CLUB, "user-1", "orders-1");

    assert.equal(record.status, "requested");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "kit.orders.requested"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedOrders(db, { status: "delivered" });
    const service = new OrdersService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "orders-1", {
          status: "delivered",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === KIT_ERROR_CODES.ORDERS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedOrders(db, { status: "requested" });
    const service = new OrdersService(db);

    const record = await service.update(CLUB, "user-1", "orders-1", {
      status: "ordered",
    });

    assert.equal(record.status, "ordered");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "kit.orders.ordered"),
    );
  });
});
