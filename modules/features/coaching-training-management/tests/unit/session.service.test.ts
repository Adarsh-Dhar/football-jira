import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SessionService } from "../../services/session.service.ts";
import { COACH_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSession(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "sess-1",
    club_id: CLUB,
    title: "Tuesday Training",
    session_date: "2026-03-10",
    start_time: "18:00",
    location: "Main Pitch",
    focus: "Possession",
    status: "planned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_sessions", [row]);
  return row;
}

describe("SessionService", () => {
  it("creates a planned session and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SessionService(db);

    const session = await service.create(CLUB, "user-1", {
      title: "Tuesday Training",
      sessionDate: "2026-03-10",
      startTime: "18:00",
    });

    assert.equal(session.status, "planned");
    assert.equal(session.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "coach.session.created");
  });

  it("cancels a planned session and emits a cancelled event", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    const service = new SessionService(db);

    const updated = await service.update(CLUB, "user-1", "sess-1", {
      status: "cancelled",
    }, "corr-1");

    assert.equal(updated.status, "cancelled");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.session.cancelled"),
    );
  });

  it("reinstates a cancelled session back to planned", async () => {
    const db = new FakeSqlClient();
    seedSession(db, { status: "cancelled" });
    const service = new SessionService(db);

    const updated = await service.update(CLUB, "user-1", "sess-1", {
      status: "planned",
    });

    assert.equal(updated.status, "planned");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.session.reinstated"),
    );
  });

  it("emits rescheduled when the session date changes", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    const service = new SessionService(db);

    const updated = await service.update(CLUB, "user-1", "sess-1", {
      sessionDate: "2026-03-12",
    });

    assert.equal(updated.sessionDate, "2026-03-12");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.session.rescheduled"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSession(db, { status: "completed" });
    const service = new SessionService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "sess-1", {
          status: "planned",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COACH_ERROR_CODES.SESSION_INVALID_STATUS,
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    const service = new SessionService(db);

    await assert.rejects(
      () => service.get("other-club", "sess-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COACH_ERROR_CODES.SESSION_NOT_FOUND,
    );
  });
});
