import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CategoriesService } from "../../services/categories.service.ts";
import { DISC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedCategories(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "categories-1",
    club_id: CLUB,
    name: null,
    category_group: null,
    policy_id: null,
    default_amount: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("disc_categories", [row]);
  return row;
}

describe("CategoriesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new CategoriesService(db);

    const record = await service.create(CLUB, "user-1", {
      name: "test-name",
      categoryGroup: "test-categoryGroup",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "disc.categories.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedCategories(db);
    const service = new CategoriesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new CategoriesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedCategories(db, { status: "retired" });
    const service = new CategoriesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "categories-1", {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === DISC_ERROR_CODES.CATEGORIES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedCategories(db, { status: "active" });
    const service = new CategoriesService(db);

    const record = await service.update(CLUB, "user-1", "categories-1", {
      status: "retired",
    });

    assert.equal(record.status, "retired");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "disc.categories.retired"),
    );
  });
});
