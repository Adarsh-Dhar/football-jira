import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ContentCalendarService } from "../../services/content-calendar.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedContentCalendar(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "content_calendar-1",
    club_id: CLUB,
    title: null,
    platform: null,
    scheduled_at: null,
    player_id: null,
    status: "idea",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_content_calendar", [row]);
  return row;
}

describe("ContentCalendarService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ContentCalendarService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      platform: "test-platform",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "idea");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.content_calendar.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedContentCalendar(db);
    const service = new ContentCalendarService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ContentCalendarService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedContentCalendar(db, { status: "idea" });
    const service = new ContentCalendarService(db);

    const record = await service.approve(CLUB, "user-1", "content_calendar-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.content_calendar.approved"),
    );
  });

  it("Reject emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedContentCalendar(db, { status: "idea" });
    const service = new ContentCalendarService(db);

    const record = await service.reject(CLUB, "user-1", "content_calendar-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.content_calendar.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedContentCalendar(db, { status: "published" });
    const service = new ContentCalendarService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "content_calendar-1", {
          status: "published",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.CONTENT_CALENDAR_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedContentCalendar(db, { status: "idea" });
    const service = new ContentCalendarService(db);

    const record = await service.update(CLUB, "user-1", "content_calendar-1", {
      status: "drafted",
    });

    assert.equal(record.status, "drafted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.content_calendar.drafted"),
    );
  });
});
