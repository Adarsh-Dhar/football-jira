import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ScoutingAssignmentsService } from "../../services/scouting-assignments.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedScoutingAssignments(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "scouting_assignments-1",
    club_id: CLUB,
    title: null,
    scout_id: null,
    target_id: null,
    fixture_id: null,
    due_on: null,
    status: "assigned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_scouting_assignments", [row]);
  return row;
}

describe("ScoutingAssignmentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ScoutingAssignmentsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "assigned");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "recruit.scouting_assignments.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedScoutingAssignments(db);
    const service = new ScoutingAssignmentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ScoutingAssignmentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Complete emits a completed event", async () => {
    const db = new FakeSqlClient();
    seedScoutingAssignments(db, { status: "assigned" });
    const service = new ScoutingAssignmentsService(db);

    const record = await service.complete(CLUB, "user-1", "scouting_assignments-1");

    assert.equal(record.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.scouting_assignments.completed"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedScoutingAssignments(db, { status: "completed" });
    const service = new ScoutingAssignmentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "scouting_assignments-1", {
          status: "assigned",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.SCOUTING_ASSIGNMENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedScoutingAssignments(db, { status: "assigned" });
    const service = new ScoutingAssignmentsService(db);

    const record = await service.update(CLUB, "user-1", "scouting_assignments-1", {
      status: "completed",
    });

    assert.equal(record.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.scouting_assignments.completed"),
    );
  });
});
