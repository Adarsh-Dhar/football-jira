import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CoachAssignmentService } from "../../services/coach-assignment.service.ts";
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

function seedAssignment(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "asg-1",
    club_id: CLUB,
    session_id: "sess-1",
    coach_id: "coach-1",
    role: "assistant_coach",
    status: "assigned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_coach_assignments", [row]);
  return row;
}

describe("CoachAssignmentService", () => {
  it("assigns a coach to a session and emits an assigned event", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    const service = new CoachAssignmentService(db);

    const assignment = await service.create(CLUB, "user-1", {
      sessionId: "sess-1",
      coachId: "coach-1",
      role: "assistant_coach",
    });

    assert.equal(assignment.status, "assigned");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.coach_assignment.assigned"),
    );
  });

  it("rejects assignments for cancelled sessions", async () => {
    const db = new FakeSqlClient();
    seedSession(db, { status: "cancelled" });
    const service = new CoachAssignmentService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          sessionId: "sess-1",
          coachId: "coach-1",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("rejects duplicate active assignments", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedAssignment(db);
    const service = new CoachAssignmentService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          sessionId: "sess-1",
          coachId: "coach-1",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("confirms an assignment and emits a confirmed event", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedAssignment(db);
    const service = new CoachAssignmentService(db);

    const updated = await service.update(CLUB, "user-1", "asg-1", {
      status: "confirmed",
    });

    assert.equal(updated.status, "confirmed");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.coach_assignment.confirmed"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedAssignment(db, { status: "confirmed" });
    const service = new CoachAssignmentService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "asg-1", {
          status: "assigned",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.COACH_ASSIGNMENT_INVALID_STATUS,
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedAssignment(db);
    const service = new CoachAssignmentService(db);

    await assert.rejects(
      () => service.get("other-club", "asg-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.COACH_ASSIGNMENT_NOT_FOUND,
    );
  });
});
