import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ContentItemsService } from "../../services/content-items.service.ts";
import { MKTG_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedContentItems(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "content_items-1",
    club_id: CLUB,
    title: null,
    content_type: null,
    fixture_id: null,
    body: null,
    publish_at: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("mktg_content_items", [row]);
  return row;
}

describe("ContentItemsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ContentItemsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "mktg.content_items.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedContentItems(db);
    const service = new ContentItemsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ContentItemsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedContentItems(db, { status: "draft" });
    const service = new ContentItemsService(db);

    const record = await service.approve(CLUB, "user-1", "content_items-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mktg.content_items.approved"),
    );
  });

  it("Publish emits a published event", async () => {
    const db = new FakeSqlClient();
    seedContentItems(db, { status: "draft" });
    const service = new ContentItemsService(db);

    const record = await service.publish(CLUB, "user-1", "content_items-1");

    assert.equal(record.status, "published");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mktg.content_items.published"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedContentItems(db, { status: "published" });
    const service = new ContentItemsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "content_items-1", {
          status: "published",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MKTG_ERROR_CODES.CONTENT_ITEMS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedContentItems(db, { status: "draft" });
    const service = new ContentItemsService(db);

    const record = await service.update(CLUB, "user-1", "content_items-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mktg.content_items.approved"),
    );
  });
});
