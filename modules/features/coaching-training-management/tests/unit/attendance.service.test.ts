import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AttendanceService } from "../../services/attendance.service.ts";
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
    location: null,
    focus: null,
    status: "planned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_sessions", [row]);
  return row;
}

function seedAttendance(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "att-1",
    club_id: CLUB,
    session_id: "sess-1",
    player_id: "player-1",
    note: null,
    status: "expected",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_attendance", [row]);
  return row;
}

describe("AttendanceService", () => {
  it("records expected attendance for a session", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    const service = new AttendanceService(db);

    const record = await service.create(CLUB, "user-1", {
      sessionId: "sess-1",
      playerId: "player-1",
    });

    assert.equal(record.status, "expected");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.attendance.recorded"),
    );
  });

  it("rejects attendance for unknown sessions", async () => {
    const db = new FakeSqlClient();
    const service = new AttendanceService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          sessionId: "missing-session",
          playerId: "player-1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.ATTENDANCE_SESSION_NOT_FOUND,
    );
  });

  it("rejects attendance for cancelled sessions", async () => {
    const db = new FakeSqlClient();
    seedSession(db, { status: "cancelled" });
    const service = new AttendanceService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          sessionId: "sess-1",
          playerId: "player-1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.ATTENDANCE_SESSION_CANCELLED,
    );
  });

  it("rejects duplicate attendance for the same player and session", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedAttendance(db);
    const service = new AttendanceService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          sessionId: "sess-1",
          playerId: "player-1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COACH_ERROR_CODES.ATTENDANCE_DUPLICATE,
    );
  });

  it("emits status_changed when attendance status changes", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedAttendance(db);
    const service = new AttendanceService(db);

    const updated = await service.update(CLUB, "user-1", "att-1", {
      status: "present",
    });

    assert.equal(updated.status, "present");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.attendance.status_changed"),
    );
  });

  it("rejects unknown attendance statuses", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedAttendance(db);
    const service = new AttendanceService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "att-1", {
          status: "unknown",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });
});
