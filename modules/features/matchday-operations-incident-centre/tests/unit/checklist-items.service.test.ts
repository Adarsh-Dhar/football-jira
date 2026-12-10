import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ChecklistItemsService } from "../../services/checklist-items.service.ts";
import { MDAY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedChecklistItems(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "checklist_items-1",
    club_id: CLUB,
    title: null,
    plan_id: null,
    department_id: null,
    owner_id: null,
    due_at: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("mday_checklist_items", [row]);
  return row;
}

describe("ChecklistItemsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ChecklistItemsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "mday.checklist_items.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedChecklistItems(db);
    const service = new ChecklistItemsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ChecklistItemsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Complete emits a done event", async () => {
    const db = new FakeSqlClient();
    seedChecklistItems(db, { status: "open" });
    const service = new ChecklistItemsService(db);

    const record = await service.complete(CLUB, "user-1", "checklist_items-1");

    assert.equal(record.status, "done");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mday.checklist_items.done"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedChecklistItems(db, { status: "done" });
    const service = new ChecklistItemsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "checklist_items-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MDAY_ERROR_CODES.CHECKLIST_ITEMS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedChecklistItems(db, { status: "open" });
    const service = new ChecklistItemsService(db);

    const record = await service.update(CLUB, "user-1", "checklist_items-1", {
      status: "done",
    });

    assert.equal(record.status, "done");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mday.checklist_items.done"),
    );
  });
});
