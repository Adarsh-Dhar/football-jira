import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { EventReportsService } from "../../services/event-reports.service.ts";
import { CEVENT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedEventReports(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "event_reports-1",
    club_id: CLUB,
    event_id: null,
    title: null,
    summary: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("cevent_event_reports", [row]);
  return row;
}

describe("EventReportsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new EventReportsService(db);

    const record = await service.create(CLUB, "user-1", {
      eventId: "test-eventId",
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "cevent.event_reports.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedEventReports(db);
    const service = new EventReportsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new EventReportsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedEventReports(db, { status: "final" });
    const service = new EventReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "event_reports-1", {
          status: "final",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CEVENT_ERROR_CODES.EVENT_REPORTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedEventReports(db, { status: "draft" });
    const service = new EventReportsService(db);

    const record = await service.update(CLUB, "user-1", "event_reports-1", {
      status: "final",
    });

    assert.equal(record.status, "final");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cevent.event_reports.final"),
    );
  });
});
