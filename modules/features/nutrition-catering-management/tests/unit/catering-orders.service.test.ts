import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CateringOrdersService } from "../../services/catering-orders.service.ts";
import { NUTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedCateringOrders(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "catering_orders-1",
    club_id: CLUB,
    supplier_id: null,
    event_ref: null,
    order_date: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("nutr_catering_orders", [row]);
  return row;
}

describe("CateringOrdersService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new CateringOrdersService(db);

    const record = await service.create(CLUB, "user-1", {});

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "nutr.catering_orders.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedCateringOrders(db);
    const service = new CateringOrdersService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new CateringOrdersService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedCateringOrders(db, { status: "delivered" });
    const service = new CateringOrdersService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "catering_orders-1", {
          status: "delivered",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === NUTR_ERROR_CODES.CATERING_ORDERS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedCateringOrders(db, { status: "requested" });
    const service = new CateringOrdersService(db);

    const record = await service.update(CLUB, "user-1", "catering_orders-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.catering_orders.confirmed"),
    );
  });
});
