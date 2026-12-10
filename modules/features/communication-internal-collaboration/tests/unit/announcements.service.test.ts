import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AnnouncementsService } from "../../services/announcements.service.ts";
import { COMMS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAnnouncements(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "announcements-1",
    club_id: CLUB,
    title: null,
    body: null,
    audience: null,
    published_at: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comms_announcements", [row]);
  return row;
}

describe("AnnouncementsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AnnouncementsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comms.announcements.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAnnouncements(db);
    const service = new AnnouncementsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AnnouncementsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedAnnouncements(db, { status: "draft" });
    const service = new AnnouncementsService(db);

    const record = await service.approve(CLUB, "user-1", "announcements-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comms.announcements.approved"),
    );
  });

  it("Publish emits a published event", async () => {
    const db = new FakeSqlClient();
    seedAnnouncements(db, { status: "draft" });
    const service = new AnnouncementsService(db);

    const record = await service.publish(CLUB, "user-1", "announcements-1");

    assert.equal(record.status, "published");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comms.announcements.published"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAnnouncements(db, { status: "published" });
    const service = new AnnouncementsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "announcements-1", {
          status: "published",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMMS_ERROR_CODES.ANNOUNCEMENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAnnouncements(db, { status: "draft" });
    const service = new AnnouncementsService(db);

    const record = await service.update(CLUB, "user-1", "announcements-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comms.announcements.approved"),
    );
  });
});
