import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MenusService } from "../../services/menus.service.ts";
import { NUTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMenus(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "menus-1",
    club_id: CLUB,
    name: null,
    meal_type: null,
    items: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("nutr_menus", [row]);
  return row;
}

describe("MenusService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MenusService(db);

    const record = await service.create(CLUB, "user-1", {
      name: "test-name",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "nutr.menus.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMenus(db);
    const service = new MenusService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MenusService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedMenus(db, { status: "draft" });
    const service = new MenusService(db);

    const record = await service.approve(CLUB, "user-1", "menus-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.menus.approved"),
    );
  });

  it("Reject emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedMenus(db, { status: "draft" });
    const service = new MenusService(db);

    const record = await service.reject(CLUB, "user-1", "menus-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.menus.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedMenus(db, { status: "retired" });
    const service = new MenusService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "menus-1", {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === NUTR_ERROR_CODES.MENUS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedMenus(db, { status: "draft" });
    const service = new MenusService(db);

    const record = await service.update(CLUB, "user-1", "menus-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.menus.approved"),
    );
  });
});
