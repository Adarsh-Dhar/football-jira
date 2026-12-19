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
    observation_note: null,
    status: "assigned",
    completed_at: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_scouting_assignments", [row]);
  return row;
}

function seedScoutLink(
  db: FakeSqlClient,
  { staffId = "staff-1", userId = "user-1" } = {},
) {
  db.seed("hr_staff", [
    { id: staffId, club_id: CLUB, full_name: "Scout One", status: "active" },
  ]);
  db.seed("recruit_scout_accounts", [
    {
      id: "scout-account-1",
      club_id: CLUB,
      staff_id: staffId,
      user_id: userId,
    },
  ]);
}

const SCOUT_CALLER = {
  userId: "user-1",
  permissions: ["recruit.scouting-assignments.read"],
};
const MANAGER_CALLER = {
  userId: "manager-1",
  permissions: ["recruit.scouting-assignments.manage"],
};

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

  it("rejects references that do not belong to the club", async () => {
    const db = new FakeSqlClient();
    const service = new ScoutingAssignmentsService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          title: "bad-scout",
          scoutId: "staff-missing",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedScoutingAssignments(db);
    const service = new ScoutingAssignmentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("scopes the list to the caller's own assignments without manage permission", async () => {
    const db = new FakeSqlClient();
    seedScoutLink(db);
    seedScoutingAssignments(db, { id: "mine", scout_id: "staff-1" });
    seedScoutingAssignments(db, { id: "theirs", scout_id: "staff-2" });
    const service = new ScoutingAssignmentsService(db);

    const result = await service.list(CLUB, {}, SCOUT_CALLER);

    assert.equal(result.data.length, 1);
    assert.equal(result.data[0]!.id, "mine");
  });

  it("returns an empty list when the caller has no scout account", async () => {
    const db = new FakeSqlClient();
    seedScoutingAssignments(db, { scout_id: "staff-1" });
    const service = new ScoutingAssignmentsService(db);

    const result = await service.list(CLUB, {}, SCOUT_CALLER);

    assert.equal(result.data.length, 0);
    assert.equal(result.meta.total, 0);
  });

  it("supports the mine filter for managers", async () => {
    const db = new FakeSqlClient();
    seedScoutLink(db, { userId: "manager-1" });
    seedScoutingAssignments(db, { id: "mine", scout_id: "staff-1" });
    seedScoutingAssignments(db, { id: "theirs", scout_id: "staff-2" });
    const service = new ScoutingAssignmentsService(db);

    const result = await service.list(CLUB, { mine: true }, MANAGER_CALLER);

    assert.equal(result.data.length, 1);
    assert.equal(result.data[0]!.id, "mine");
  });

  it("filters the list by target", async () => {
    const db = new FakeSqlClient();
    seedScoutingAssignments(db, { id: "a", target_id: "target-1" });
    seedScoutingAssignments(db, { id: "b", target_id: "target-2" });
    const service = new ScoutingAssignmentsService(db);

    const result = await service.list(CLUB, { targetId: "target-1" });

    assert.equal(result.data.length, 1);
    assert.equal(result.data[0]!.id, "a");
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

  it("hides other scouts' assignments from non-managers", async () => {
    const db = new FakeSqlClient();
    seedScoutLink(db);
    seedScoutingAssignments(db, { scout_id: "staff-2" });
    const service = new ScoutingAssignmentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "scouting_assignments-1", SCOUT_CALLER),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Complete emits a completed event and stamps completed_at", async () => {
    const db = new FakeSqlClient();
    seedScoutingAssignments(db, { status: "assigned" });
    const service = new ScoutingAssignmentsService(db);

    const record = await service.complete(CLUB, "user-1", "scouting_assignments-1");

    assert.equal(record.status, "completed");
    assert.ok(record.completedAt);
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.scouting_assignments.completed"),
    );
  });

  it("start moves an assignment to in_progress for the assigned scout", async () => {
    const db = new FakeSqlClient();
    seedScoutLink(db);
    seedScoutingAssignments(db, { scout_id: "staff-1", status: "assigned" });
    const service = new ScoutingAssignmentsService(db);

    const record = await service.start(
      CLUB,
      "user-1",
      "scouting_assignments-1",
      undefined,
      SCOUT_CALLER,
    );

    assert.equal(record.status, "in_progress");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.scouting_assignments.in_progress"),
    );
  });

  it("start rejects a scout who is not assigned to the task", async () => {
    const db = new FakeSqlClient();
    seedScoutLink(db);
    seedScoutingAssignments(db, { scout_id: "staff-2", status: "assigned" });
    const service = new ScoutingAssignmentsService(db);

    await assert.rejects(
      () =>
        service.start(
          CLUB,
          "user-1",
          "scouting_assignments-1",
          undefined,
          SCOUT_CALLER,
        ),
      (error: unknown) =>
        error instanceof HttpError && error.status === 403,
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
