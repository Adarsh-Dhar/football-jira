import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CalendarEntriesService } from "../../services/calendar-entries.service.ts";
import { SEASON_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedCalendarEntries(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "calendar_entries-1",
    club_id: CLUB,
    title: null,
    season_id: null,
    entry_type: null,
    starts_on: null,
    ends_on: null,
    status: "planned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("season_calendar_entries", [row]);
  return row;
}

describe("CalendarEntriesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new CalendarEntriesService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "planned");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "season.calendar_entries.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedCalendarEntries(db);
    const service = new CalendarEntriesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new CalendarEntriesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedCalendarEntries(db, { status: "cancelled" });
    const service = new CalendarEntriesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "calendar_entries-1", {
          status: "planned",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEASON_ERROR_CODES.CALENDAR_ENTRIES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedCalendarEntries(db, { status: "planned" });
    const service = new CalendarEntriesService(db);

    const record = await service.update(CLUB, "user-1", "calendar_entries-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "season.calendar_entries.confirmed"),
    );
  });
});
