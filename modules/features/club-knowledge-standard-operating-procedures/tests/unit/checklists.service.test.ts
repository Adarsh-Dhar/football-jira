import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ChecklistsService } from "../../services/checklists.service.ts";
import { SOP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedChecklists(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "checklists-1",
    club_id: CLUB,
    title: null,
    context: null,
    items: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("sop_checklists", [row]);
  return row;
}

describe("ChecklistsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ChecklistsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "sop.checklists.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedChecklists(db);
    const service = new ChecklistsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ChecklistsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedChecklists(db, { status: "retired" });
    const service = new ChecklistsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "checklists-1", {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SOP_ERROR_CODES.CHECKLISTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedChecklists(db, { status: "draft" });
    const service = new ChecklistsService(db);

    const record = await service.update(CLUB, "user-1", "checklists-1", {
      status: "active",
    });

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sop.checklists.active"),
    );
  });
});
