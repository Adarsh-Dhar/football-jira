import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GovernanceCalendarService } from "../../services/governance-calendar.service.ts";
import { GOV_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedGovernanceCalendar(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "governance_calendar-1",
    club_id: CLUB,
    title: null,
    due_on: null,
    owner_id: null,
    status: "upcoming",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("gov_governance_calendar", [row]);
  return row;
}

describe("GovernanceCalendarService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new GovernanceCalendarService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      dueOn: "test-dueOn",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "upcoming");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "gov.governance_calendar.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedGovernanceCalendar(db);
    const service = new GovernanceCalendarService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new GovernanceCalendarService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedGovernanceCalendar(db, { status: "done" });
    const service = new GovernanceCalendarService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "governance_calendar-1", {
          status: "upcoming",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === GOV_ERROR_CODES.GOVERNANCE_CALENDAR_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedGovernanceCalendar(db, { status: "upcoming" });
    const service = new GovernanceCalendarService(db);

    const record = await service.update(CLUB, "user-1", "governance_calendar-1", {
      status: "done",
    });

    assert.equal(record.status, "done");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "gov.governance_calendar.done"),
    );
  });
});
