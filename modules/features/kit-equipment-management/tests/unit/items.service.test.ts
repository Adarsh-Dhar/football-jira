import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ItemsService } from "../../services/items.service.ts";
import { KIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedItems(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "items-1",
    club_id: CLUB,
    name: null,
    category: null,
    sku: null,
    size: null,
    status: "in_stock",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("kit_items", [row]);
  return row;
}

describe("ItemsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ItemsService(db);

    const record = await service.create(CLUB, "user-1", {
      name: "test-name",
      category: "test-category",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "in_stock");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "kit.items.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedItems(db);
    const service = new ItemsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ItemsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedItems(db, { status: "retired" });
    const service = new ItemsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "items-1", {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === KIT_ERROR_CODES.ITEMS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedItems(db, { status: "in_stock" });
    const service = new ItemsService(db);

    const record = await service.update(CLUB, "user-1", "items-1", {
      status: "issued",
    });

    assert.equal(record.status, "issued");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "kit.items.issued"),
    );
  });
});
